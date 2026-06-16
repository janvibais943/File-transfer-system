const crypto = require('crypto');
const { poly1305 } = require('./poly1305');

/**
 * Runs a performance benchmark comparison between SHA-256, HMAC-SHA256, and Poly1305.
 * @param {number} sizeInBytes Size of the buffer to process
 * @param {number} iterations Number of iterations to average
 * @returns {object} Benchmark metrics
 */
function runBenchmarkForSize(sizeInBytes, iterations = 10) {
  const data = crypto.randomBytes(sizeInBytes);
  const key = crypto.randomBytes(32);

  let totalTimeSha = 0;
  let totalCpuSha = 0;
  let totalMemSha = 0;

  let totalTimeHmac = 0;
  let totalCpuHmac = 0;
  let totalMemHmac = 0;

  let totalTimePoly = 0;
  let totalCpuPoly = 0;
  let totalMemPoly = 0;

  for (let i = 0; i < iterations; i++) {
    // Force garbage collection hint if running node with --expose-gc (optional, otherwise standard GC)
    if (global.gc) global.gc();

    // --- SHA-256 ---
    const startMemSha = process.memoryUsage().heapUsed;
    const startCpuSha = process.cpuUsage();
    const startSha = process.hrtime.bigint();
    
    const shaHash = crypto.createHash('sha256').update(data).digest();
    
    const endSha = process.hrtime.bigint();
    const endCpuSha = process.cpuUsage(startCpuSha);
    const endMemSha = process.memoryUsage().heapUsed;
    
    totalTimeSha += Number(endSha - startSha) / 1000000; // to ms
    totalCpuSha += (endCpuSha.user + endCpuSha.system) / 1000; // to ms
    totalMemSha += Math.max(0, endMemSha - startMemSha);

    // --- HMAC-SHA256 ---
    const startMemHmac = process.memoryUsage().heapUsed;
    const startCpuHmac = process.cpuUsage();
    const startHmac = process.hrtime.bigint();
    
    const hmacHash = crypto.createHmac('sha256', key).update(data).digest();
    
    const endHmac = process.hrtime.bigint();
    const endCpuHmac = process.cpuUsage(startCpuHmac);
    const endMemHmac = process.memoryUsage().heapUsed;
    
    totalTimeHmac += Number(endHmac - startHmac) / 1000000; // to ms
    totalCpuHmac += (endCpuHmac.user + endCpuHmac.system) / 1000; // to ms
    totalMemHmac += Math.max(0, endMemHmac - startMemHmac);

    // --- Poly1305 ---
    const startMemPoly = process.memoryUsage().heapUsed;
    const startCpuPoly = process.cpuUsage();
    const startPoly = process.hrtime.bigint();
    
    const polyTag = poly1305(data, key);
    
    const endPoly = process.hrtime.bigint();
    const endCpuPoly = process.cpuUsage(startCpuPoly);
    const endMemPoly = process.memoryUsage().heapUsed;
    
    totalTimePoly += Number(endPoly - startPoly) / 1000000; // to ms
    totalCpuPoly += (endCpuPoly.user + endCpuPoly.system) / 1000; // to ms
    totalMemPoly += Math.max(0, endMemPoly - startMemPoly);
  }

  const avgTimeSha = totalTimeSha / iterations;
  const avgTimeHmac = totalTimeHmac / iterations;
  const avgTimePoly = totalTimePoly / iterations;

  const sizeInMB = sizeInBytes / (1024 * 1024);

  return {
    sizeBytes: sizeInBytes,
    sizeFormatted: sizeInBytes < 1024 * 1024 
      ? `${(sizeInBytes / 1024).toFixed(0)} KB` 
      : `${sizeInMB.toFixed(0)} MB`,
    sha: {
      timeMs: parseFloat(avgTimeSha.toFixed(4)),
      speedMBs: parseFloat((sizeInMB / (avgTimeSha / 1000)).toFixed(2)),
      cpuMs: parseFloat((totalCpuSha / iterations).toFixed(4)),
      memBytes: Math.round(totalMemSha / iterations)
    },
    hmac: {
      timeMs: parseFloat(avgTimeHmac.toFixed(4)),
      speedMBs: parseFloat((sizeInMB / (avgTimeHmac / 1000)).toFixed(2)),
      cpuMs: parseFloat((totalCpuHmac / iterations).toFixed(4)),
      memBytes: Math.round(totalMemHmac / iterations)
    },
    poly1305: {
      timeMs: parseFloat(avgTimePoly.toFixed(4)),
      speedMBs: parseFloat((sizeInMB / (avgTimePoly / 1000)).toFixed(2)),
      cpuMs: parseFloat((totalCpuPoly / iterations).toFixed(4)),
      memBytes: Math.round(totalMemPoly / iterations)
    }
  };
}

/**
 * Runs the full suite of benchmarks over multiple sizes.
 */
function runFullBenchmark() {
  const sizes = [
    100 * 1024,      // 100 KB
    500 * 1024,      // 500 KB
    1 * 1024 * 1024, // 1 MB
    3 * 1024 * 1024  // 3 MB
  ];

  return sizes.map(size => runBenchmarkForSize(size, 5));
}

module.exports = {
  runBenchmarkForSize,
  runFullBenchmark
};
