export const collector = {
  otlpHttpEndpoint: "http://localhost:4318",
  prometheusUrl: "http://localhost:8889/metrics",
  grafanaUrl: "http://localhost:3000/d/queuert-messaging",
  prometheusUiUrl: "http://localhost:9090",
  zpagesUrl: "http://localhost:55679/debug/pipelinez",
};

export const isCollectorRunning = async (): Promise<boolean> =>
  fetch(collector.zpagesUrl, { signal: AbortSignal.timeout(1000) }).then(
    (response) => response.ok,
    () => false,
  );
