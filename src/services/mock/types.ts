export interface MockRequest {
  method: string; // lower-case
  path: string; // no base URL, no query string
  params: Record<string, unknown>;
  body: unknown;
  /** Authorization header's bearer token, if any. */
  bearer: string | null;
  headers: Record<string, string>;
}

export interface MockResponse {
  status: number;
  body: Record<string, unknown>;
}

export type Handler = (
  req: MockRequest,
  pathParams: Record<string, string>,
) => MockResponse | Promise<MockResponse>;

export interface Route {
  method: "get" | "post" | "patch" | "delete";
  /** e.g. `/checkin/meetings/:meetingId/roster` */
  pattern: string;
  handler: Handler;
}
