export async function api(path, params = {}, options) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value != null && value !== ""),
  ).toString();
  const response = await fetch(
    "/api/" + path + (query ? "?" + query : ""),
    options,
  );
  if (!response.ok) {
    throw new Error(
      "API " + response.status + ": " + (await response.text()).slice(0, 150),
    );
  }
  return response.json();
}
