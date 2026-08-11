import { certificateFileName } from "@/lib/export/filename";
import { renderCertificatePng } from "@/lib/export/png";
import { parseCertificateBody } from "@/lib/export/request";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const parsed = parseCertificateBody(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const png = await renderCertificatePng(parsed.data);

    return new Response(png, {
      headers: {
        "content-type": "image/png",
        "content-length": String(png.byteLength),
        // Safe to interpolate: the slug is only lowercase letters, digits, and
        // hyphens, so a crafted name cannot break out of the header.
        "content-disposition": `attachment; filename="${certificateFileName(parsed.data)}"`,
        "cache-control": "no-store",
      },
    });
  } catch (cause) {
    // The real reason stays in the server log; the client gets a safe message.
    console.error("PNG export failed", cause);
    return Response.json(
      { error: "Could not generate the certificate. Please try again." },
      { status: 500 },
    );
  }
}
