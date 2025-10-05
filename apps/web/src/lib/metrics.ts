interface Metric {
  name: string;
  value: number;
  timestamp: string;
  labels?: Record<string, string>;
}

class MetricsCollector {
  private metrics: Metric[] = [];

  recordRequest(endpoint: string, latency: number, status: number) {
    const metric = {
      name: 'http_request_duration_ms',
      value: latency,
      timestamp: new Date().toISOString(),
      labels: { endpoint, status: status.toString() },
    };

    this.metrics.push(metric);

    // Log for monitoring
    console.log(
      `[METRICS] ${endpoint} ${status} ${latency}ms ${new Date().toISOString()}`
    );

    // Calculate P95 periodically (simple in-memory for now)
    if (this.metrics.length % 100 === 0) {
      this.calculateP95(endpoint);
    }
  }

  recordError(endpoint: string, error: string) {
    const metric = {
      name: 'error_count',
      value: 1,
      timestamp: new Date().toISOString(),
      labels: { endpoint, error },
    };

    this.metrics.push(metric);

    console.error(
      `[METRICS] ERROR ${endpoint}: ${error} ${new Date().toISOString()}`
    );
  }

  private calculateP95(endpoint: string) {
    const endpointMetrics = this.metrics
      .filter(
        (m) =>
          m.name === 'http_request_duration_ms' &&
          m.labels?.endpoint === endpoint
      )
      .map((m) => m.value)
      .sort((a, b) => a - b);

    if (endpointMetrics.length === 0) return;

    const p95Index = Math.floor(endpointMetrics.length * 0.95);
    const p95Value = endpointMetrics[p95Index];

    console.log(`[METRICS] P95 for ${endpoint}: ${p95Value}ms`);
  }

  // Future: OTLP export to OpenTelemetry collector
  async flush() {
    // TODO: Send to OTLP endpoint
    const metricsToFlush = [...this.metrics];
    this.metrics = [];
    return metricsToFlush;
  }

  getMetrics() {
    return [...this.metrics];
  }

  clear() {
    this.metrics = [];
  }
}

export const metrics = new MetricsCollector();

// Middleware helper
export function withMetrics<T>(
  endpoint: string,
  handler: () => Promise<T>
): Promise<T> {
  const start = Date.now();

  return handler()
    .then((result) => {
      metrics.recordRequest(endpoint, Date.now() - start, 200);
      return result;
    })
    .catch((error) => {
      metrics.recordError(endpoint, error.message);
      metrics.recordRequest(endpoint, Date.now() - start, 500);
      throw error;
    });
}
