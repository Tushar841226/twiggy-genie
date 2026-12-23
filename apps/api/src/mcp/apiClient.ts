
export async function callCommerceAPI(
  token: string,
  endpoint: string,
  method: "GET" | "POST" | "DELETE" = "GET",
  body?: unknown
) {
  const port = Number(process.env.PORT) || 5000;
  const baseURL = `http://127.0.0.1:${port}`;

  const response = await fetch(
    `${baseURL}${endpoint}`,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body:
        body !== undefined && method !== "GET"
          ? JSON.stringify(body)
          : undefined,
      signal: AbortSignal.timeout(15000),
    }
  );

  const data = await response.json();

  return {
    success: response.ok,
    status: response.status,
    data,
  };
}
