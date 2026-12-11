// Voice input has been removed from the survey. This address no longer does anything.
export async function POST() {
  return Response.json({ error: 'Voice input is not available.' }, { status: 410 });
}
