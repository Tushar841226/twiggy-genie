
export function sleep(ms: number) {
  return new Promise<void>((resolve) =>
    setTimeout(resolve, ms)
  );
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  for (
    let attempt = 1;
    attempt <= maxAttempts;
    attempt++
  ) {
    try {
      return await operation();
    } catch (error) {
      const apiError = error as {
        status?: number;
        code?: number | string;
        message?: string;
      };

      const status = Number(
        apiError?.status ?? apiError?.code
      );

      const message = apiError?.message ?? "";

      const retryable =
        [429, 500, 502, 503, 504].includes(status) ||
        /RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(message);

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }

      const delay =
        (status === 429 ? 30000 : 5000) *
        Math.pow(2, attempt - 1);

      const jitter = Math.floor(
        Math.random() * 1000
      );

      console.warn("Gemini retry:", {
        status,
        attempt,
        maxAttempts,
        waitingSeconds: Math.round(
          (delay + jitter) / 1000
        ),
      });

      await sleep(delay + jitter);
    }
  }

  throw new Error("Retry attempts exhausted");
}
