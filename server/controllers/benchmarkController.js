const os = require('os');
const { runFullBenchmark } = require('../utils/benchmark');

// @desc    Run benchmark suite and return performance comparisons
// @route   GET /api/benchmark
// @access  Private (or Public, but private is better)
const getBenchmarkResults = async (req, res) => {
  try {
    // Run the benchmark calculations
    const results = runFullBenchmark();

    // Fetch basic server stats
    const cpus = os.cpus();
    const cpuModel = cpus.length > 0 ? cpus[0].model : 'Unknown';
    const totalMemoryGB = (os.totalmem() / (1024 * 1024 * 1024)).toFixed(1);

    res.status(200).json({
      success: true,
      results,
      systemInfo: {
        cpuModel,
        cores: cpus.length,
        totalMemoryGB,
        platform: process.platform,
        arch: process.arch,
        nodeVersion: process.version
      }
    });
  } catch (error) {
    console.error('Benchmark API Error:', error.message);
    res.status(500).json({ success: false, message: 'Benchmark execution failed' });
  }
};

module.exports = {
  getBenchmarkResults
};
