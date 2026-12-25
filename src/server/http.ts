// STUB: the real implementation arrives in the code step of task 8.

export async function readJson(request: Request): Promise<unknown> {
  void request;
  throw new Error("not implemented");
}

export function errorResponse(status: number, code: string, message: string): Response {
  void [status, code, message];
  throw new Error("not implemented");
}

export function serviceErrorResponse(error: string): Response {
  void error;
  throw new Error("not implemented");
}

// Deliberately does not catch yet, so the property test fails until the code step.
export async function withErrorHandling(handler: () => Promise<Response>): Promise<Response> {
  return handler();
}
