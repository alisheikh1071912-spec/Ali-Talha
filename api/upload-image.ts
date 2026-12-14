export async function POST() {
  return Response.json(
    {
      error:
        'Local file uploads require a persistent server disk. On Vercel, please paste an external hosted image URL (from ImgBB, Cloudinary, or Firebase Storage) in the image field.',
    },
    { status: 400 }
  );
}
