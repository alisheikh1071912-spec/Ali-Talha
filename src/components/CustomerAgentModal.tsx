import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MessageSquare,
  Mic,
  PhoneCall,
  PhoneOff,
  Send,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { StoreSettings } from '../data/catalog';
import { createCallLogInFirestore } from '../lib/firebase';

interface CustomerAgentModalProps {
  isOpen: boolean;
  storeSettings: StoreSettings;
  initialTab?: 'voice' | 'chat';
  initialOrderCode?: string;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
}

function pcmFloat32ToBase64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return float32;
}

export default function CustomerAgentModal({
  isOpen,
  storeSettings,
  initialTab = 'voice',
  initialOrderCode = '',
  onClose,
}: CustomerAgentModalProps) {
  const [activeTab, setActiveTab] = useState<'voice' | 'chat'>(initialTab);
  const [callerName, setCallerName] = useState('');
  const [orderCode, setOrderCode] = useState(initialOrderCode);

  // Voice Call State
  const [callState, setCallState] = useState<'idle' | 'connecting' | 'live' | 'ended'>('idle');
  const [callError, setCallError] = useState('');
  const [callTranscripts, setCallTranscripts] = useState<{ speaker: string; text: string }[]>([]);

  // Text Chat Concierge State
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'agent',
      text: `Assalam-o-Alaikum! I am ${storeSettings.brand} Store Support & COD Verification Agent. Ask about our PKR 2,000 cargos, kittos, sizing, ${storeSettings.area} store hours, or share your Order Code to verify dispatch.`,
    },
  ]);

  // Refs for WebSocket & AudioContexts (zero stale closures inside audio callbacks)
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextStartTimeRef = useRef<number>(0);
  const transcriptsRef = useRef<{ speaker: string; text: string }[]>([]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialOrderCode) {
      setOrderCode(initialOrderCode);
    }
  }, [initialOrderCode]);

  useEffect(() => {
    transcriptsRef.current = callTranscripts;
  }, [callTranscripts]);

  const stopPlaybackQueue = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  };

  const cleanupVoiceSession = async (saveLog: boolean) => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    stopPlaybackQueue();
    if (inputCtxRef.current) {
      await inputCtxRef.current.close().catch(() => undefined);
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      await outputCtxRef.current.close().catch(() => undefined);
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close
      }
      wsRef.current = null;
    }

    if (saveLog && transcriptsRef.current.length > 0) {
      const summary = transcriptsRef.current
        .slice(-4)
        .map((t) => `${t.speaker}: ${t.text}`)
        .join(' | ')
        .slice(0, 480);
      createCallLogInFirestore({
        orderCode: orderCode || 'GENERAL',
        callerName: callerName || 'Voice Caller',
        agentChannel: 'voice_call',
        outcome: orderCode ? 'verified' : 'answered',
        summary: summary || 'Completed voice support call with ALI Agent.',
      }).catch((err) => console.error('Failed to save voice call log:', err));
    }
  };

  useEffect(() => {
    if (!isOpen) {
      cleanupVoiceSession(false);
      setCallState('idle');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const startLiveCall = async () => {
    setCallError('');
    setCallTranscripts([]);
    setCallState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-call`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            ready?: boolean;
            audio?: string;
            interrupted?: boolean;
            inputTranscript?: string;
            outputTranscript?: string;
            error?: string;
            closed?: boolean;
          };

          if (msg.error) {
            setCallError(msg.error);
            setCallState('ended');
            cleanupVoiceSession(false);
            return;
          }

          if (msg.ready) {
            setCallState('live');
            if (orderCode.trim()) {
              ws.send(
                JSON.stringify({
                  text: `Store info: Brand ${storeSettings.brand}, Area ${storeSettings.area}, Address ${storeSettings.address}, Hours ${storeSettings.hours}, WhatsApp +${storeSettings.whatsappNumber}, Free delivery PKR ${storeSettings.freeDeliveryThreshold}+. Customer ${callerName || 'Caller'} is calling regarding Order Code ${orderCode.trim()}. Greet them and help verify or answer their question.`,
                })
              );
            } else {
              ws.send(
                JSON.stringify({
                  text: `Store info: Brand ${storeSettings.brand}, Area ${storeSettings.area}, Address ${storeSettings.address}, Hours ${storeSettings.hours}, WhatsApp +${storeSettings.whatsappNumber}. A customer just connected on the voice line. Greet them warmly as ${storeSettings.brand} Store support.`,
                })
              );
            }
          }

          if (msg.interrupted) {
            stopPlaybackQueue();
          }

          if (msg.audio && outputCtxRef.current) {
            const ctx = outputCtxRef.current;
            const samples = base64PcmToFloat32(msg.audio);
            const buffer = ctx.createBuffer(1, samples.length, 24000);
            buffer.copyToChannel(new Float32Array(samples), 0);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            const startAt = Math.max(ctx.currentTime, nextStartTimeRef.current);
            source.start(startAt);
            nextStartTimeRef.current = startAt + buffer.duration;
            activeSourcesRef.current.push(source);
            source.onended = () => {
              activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
            };
          }

          if (msg.inputTranscript) {
            setCallTranscripts((prev) => [
              ...prev,
              { speaker: callerName || 'You', text: msg.inputTranscript! },
            ]);
          }
          if (msg.outputTranscript) {
            setCallTranscripts((prev) => [
              ...prev,
              { speaker: 'ALI Agent', text: msg.outputTranscript! },
            ]);
          }
          if (msg.closed) {
            setCallState('ended');
            cleanupVoiceSession(true);
          }
        } catch {
          // Ignore malformed WS frame
        }
      };

      ws.onerror = () => {
        setCallError(
          'Live voice calls require a persistent WebSocket host. Please switch to the Chat & Verify COD tab—it works everywhere.'
        );
        setCallState('ended');
        cleanupVoiceSession(false);
      };

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          const base64 = pcmFloat32ToBase64(e.inputBuffer.getChannelData(0));
          wsRef.current.send(JSON.stringify({ audio: base64 }));
        }
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone access is required for live voice calls. You can also use the Chat & Verify tab.';
      setCallError(msg);
      setCallState('idle');
      cleanupVoiceSession(false);
    }
  };

  const handleEndCall = async () => {
    setCallState('ended');
    await cleanupVoiceSession(true);
  };

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatInput('');
    setChatError('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/agent/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          customerContext: `Store: ${storeSettings.brand} (${storeSettings.area}), Address: ${storeSettings.address}, Hours: ${storeSettings.hours}, WhatsApp: +${storeSettings.whatsappNumber}, Free Delivery: PKR ${storeSettings.freeDeliveryThreshold}+ | Caller Name: ${callerName || 'Visitor'}, Order Code: ${orderCode || 'None provided'}`,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        outcome?: 'verified' | 'flagged' | 'answered' | 'callback_requested';
        detectedOrderCode?: string;
        error?: string;
      };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Agent response failed');
      }

      const replyText = data.reply || 'Thanks for reaching out to ALI Store!';
      setChatMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'agent', text: replyText },
      ]);

      createCallLogInFirestore({
        orderCode: data.detectedOrderCode || orderCode || 'INQUIRY',
        callerName: callerName || 'Chat Visitor',
        agentChannel: 'chat_concierge',
        outcome: data.outcome || 'answered',
        summary: `Q: ${trimmed.slice(0, 180)} | A: ${replyText.slice(0, 220)}`,
      }).catch((err) => console.error('Failed to log chat summary:', err));
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach support agent.');
    } finally {
      setChatLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ALI Customer Call and COD Verification Agent"
    >
      <div
        onClick={() => {
          cleanupVoiceSession(false);
          onClose();
        }}
        aria-hidden="true"
        className="fixed inset-0 bg-[#111111]/70 backdrop-blur-xs"
      />

      <div className="relative z-10 w-full max-w-lg bg-[#FAF9F6] text-[#1A1A1A] rounded-lg border border-[#1A1A1A]/15 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="bg-[#111111] text-[#FAF9F6] px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#FF5A1F]">
              Live Voice &amp; COD Verification Desk
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {storeSettings.brand} Support &amp; Call Agent
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              cleanupVoiceSession(false);
              onClose();
            }}
            aria-label="Close support agent"
            className="p-1.5 rounded-md text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Optional Caller Info + Tab Switcher */}
        <div className="px-5 py-3 bg-[#EFECE6] border-b border-[#1A1A1A]/10 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={callerName}
              onChange={(e) => setCallerName(e.target.value)}
              placeholder="Your Name (optional)"
              aria-label="Your name"
              className="px-3 py-1.5 text-xs bg-white border border-[#1A1A1A]/15 rounded-md focus:outline-none focus:border-[#111111]"
            />
            <input
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
              placeholder="Order Code (e.g. ALI-4821)"
              aria-label="Order Code"
              className="px-3 py-1.5 text-xs bg-white border border-[#1A1A1A]/15 rounded-md focus:outline-none focus:border-[#111111] tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#FAF9F6] rounded-md border border-[#1A1A1A]/10">
            <button
              type="button"
              onClick={() => setActiveTab('voice')}
              className={`py-2 text-xs font-semibold rounded inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'voice'
                  ? 'bg-[#111111] text-[#FAF9F6]'
                  : 'text-[#1A1A1A]/70 hover:text-[#111111]'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Voice Call Agent</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`py-2 text-xs font-semibold rounded inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-[#111111] text-[#FAF9F6]'
                  : 'text-[#1A1A1A]/70 hover:text-[#111111]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat &amp; Verify COD</span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'voice' ? (
          <div className="p-5 flex-1 overflow-y-auto space-y-4">
            <div className="p-4 rounded-lg bg-white border border-[#1A1A1A]/10 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#111111] text-[#FF5A1F] flex items-center justify-center mx-auto">
                {callState === 'connecting' ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : callState === 'live' ? (
                  <Volume2 className="w-6 h-6" />
                ) : (
                  <Mic className="w-6 h-6" />
                )}
              </div>

              <div>
                <h3 className="font-display text-2xl font-bold text-[#111111]">
                  {callState === 'idle' && `Speak Directly to ${storeSettings.brand} Support`}
                  {callState === 'connecting' && 'Connecting Voice Line...'}
                  {callState === 'live' && 'Call Connected — Speak Now'}
                  {callState === 'ended' && 'Call Ended & Logged'}
                </h3>
                <p className="text-xs text-[#1A1A1A]/70 mt-1">
                  Ask in English or Roman Urdu about fit sizing, {storeSettings.area} store hours, or verify your COD delivery details.
                </p>
              </div>

              {callError && (
                <p className="p-2.5 rounded-md bg-[#FF5A1F]/10 border border-[#FF5A1F]/30 text-xs text-[#111111]">
                  {callError}
                </p>
              )}

              <div className="pt-1">
                {callState === 'live' || callState === 'connecting' ? (
                  <button
                    type="button"
                    onClick={handleEndCall}
                    className="px-6 py-3 bg-[#111111] hover:bg-[#1A1A1A] text-white text-xs font-semibold rounded-md inline-flex items-center gap-2 cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4 text-[#FF5A1F]" />
                    <span>End Voice Call</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startLiveCall}
                    className="px-6 py-3 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md inline-flex items-center gap-2 cursor-pointer"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>Start Voice Call</span>
                  </button>
                )}
              </div>
            </div>

            {callTranscripts.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[#1A1A1A]/60">Live Call Transcript</p>
                <div className="max-h-44 overflow-y-auto space-y-2 p-3 bg-[#EFECE6] rounded-md text-xs">
                  {callTranscripts.map((item, idx) => (
                    <div key={idx} className="leading-relaxed">
                      <span className="font-bold text-[#111111]">{item.speaker}: </span>
                      <span className="text-[#1A1A1A]/85">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-[#1A1A1A]/65">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0" />
              <span>Call summaries are logged for the {storeSettings.area} dispatch team.</span>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-[340px]">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-lg text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#111111] text-[#FAF9F6]'
                        : 'bg-white border border-[#1A1A1A]/10 text-[#1A1A1A]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1A1A]/10 text-xs text-[#1A1A1A]/60 inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking details...</span>
                  </div>
                </div>
              )}
              {chatError && (
                <p className="p-2.5 rounded-md bg-[#FF5A1F]/10 border border-[#FF5A1F]/30 text-xs text-[#111111]">
                  {chatError}
                </p>
              )}
            </div>

            <div className="px-4 py-2 border-t border-[#1A1A1A]/10 bg-[#EFECE6] flex flex-wrap gap-1.5">
              {[
                'Verify my COD order',
                'Best waist size for 5\'10"?',
                `${storeSettings.area} store hours?`,
              ].map((quickPrompt) => (
                <button
                  key={quickPrompt}
                  type="button"
                  onClick={() => setChatInput(quickPrompt)}
                  className="px-2.5 py-1 text-[11px] font-medium bg-white border border-[#1A1A1A]/10 rounded hover:border-[#111111] cursor-pointer"
                >
                  {quickPrompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3 bg-[#FAF9F6] border-t border-[#1A1A1A]/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type your question or Order Code..."
                className="flex-1 px-3 py-2 text-xs bg-white border border-[#1A1A1A]/15 rounded-md focus:outline-none focus:border-[#111111]"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="px-4 py-2 bg-[#FF5A1F] hover:bg-[#e44d17] disabled:opacity-50 text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
