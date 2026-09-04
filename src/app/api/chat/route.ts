export async function POST(request: Request) {
  const { message } = await request.json();

  return Response.json({
    response: `I received your message: "${message}". This is a simulated AI response.`,
  });
}