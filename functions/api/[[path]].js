export async function onRequest(context) {
  const url = new URL(context.request.url);
  
  // Read backend URL from environment variables, fallback to your ngrok URL
  const apiBase = context.env.BACKEND_API_URL || "https://backstage-shuffle-french.ngrok-free.dev";
  
  // Construct the target URL (e.g. /api/auth/login-url -> /auth/login-url)
  const targetPath = url.pathname.replace(/^\/api/, "");
  const backendUrl = `${apiBase.replace(/\/$/, "")}${targetPath}${url.search}`;
  
  // Clone the request with the new target URL
  const newRequest = new Request(backendUrl, {
    method: context.request.method,
    headers: context.request.headers,
    body: context.request.method !== 'GET' && context.request.method !== 'HEAD' ? context.request.body : null,
    redirect: context.request.redirect
  });
  
  try {
    const response = await fetch(newRequest);
    return response;
  } catch (err) {
    return new Response(JSON.stringify({ 
      error: "Failed to connect to backend", 
      details: err.message,
      targetUrl: backendUrl 
    }), {
      status: 502,
      headers: { "Content-Type": "application/json" }
    });
  }
}
