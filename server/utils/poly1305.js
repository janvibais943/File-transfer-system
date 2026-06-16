/**
 * Poly1305 Message Authentication Code (MAC) algorithm implementation in pure JavaScript using BigInt.
 * Compliant with RFC 7539.
 */

const p = (1n << 130n) - 5n;

/**
 * Converts a buffer/Uint8Array to a BigInt in little-endian order.
 * @param {Buffer|Uint8Array} buf 
 * @returns {bigint}
 */
function bufferToBigIntLE(buf) {
  let val = 0n;
  for (let i = buf.length - 1; i >= 0; i--) {
    val = (val << 8n) + BigInt(buf[i]);
  }
  return val;
}

/**
 * Converts a BigInt back to a 16-byte Buffer in little-endian order.
 * @param {bigint} val 
 * @returns {Buffer}
 */
function bigIntToBufferLE(val) {
  const buf = Buffer.alloc(16);
  let temp = val;
  for (let i = 0; i < 16; i++) {
    buf[i] = Number(temp & 0xFFn);
    temp >>= 8n;
  }
  return buf;
}

/**
 * Generates a 16-byte Poly1305 MAC tag.
 * @param {Buffer|Uint8Array} message The input message buffer
 * @param {Buffer|Uint8Array} key The 32-byte key buffer
 * @returns {Buffer} The 16-byte tag buffer
 */
function poly1305(message, key) {
  if (key.length !== 32) {
    throw new Error('Poly1305 key must be exactly 32 bytes');
  }

  // 1. Clamp r
  const rBytes = Buffer.from(key.slice(0, 16));
  rBytes[3]  &= 15;
  rBytes[7]  &= 15;
  rBytes[11] &= 15;
  rBytes[15] &= 15;
  rBytes[4]  &= 252;
  rBytes[8]  &= 252;
  rBytes[12]  &= 252;

  // 2. Parse r and s as little-endian BigInts
  const r = bufferToBigIntLE(rBytes);
  const s = bufferToBigIntLE(key.slice(16, 32));

  let accumulator = 0n;

  // 3. Process the message in 16-byte blocks
  const blockCount = Math.ceil(message.length / 16);
  for (let i = 0; i < blockCount; i++) {
    const start = i * 16;
    const end = Math.min(start + 16, message.length);
    const block = message.slice(start, end);

    // Read block as little-endian BigInt
    let blockVal = bufferToBigIntLE(block);

    // Add 2^(8 * block_len) (representing the 1-bit padding/prefix block indicator)
    blockVal += 1n << BigInt(8 * block.length);

    // Accumulate and multiply modulo p
    accumulator = (accumulator + blockVal) % p;
    accumulator = (accumulator * r) % p;
  }

  // 4. Final addition with s modulo 2^128
  const tagVal = (accumulator + s) % (1n << 128n);

  return bigIntToBufferLE(tagVal);
}

// Self-test block: Verify correctness when run directly using the RFC 7539 test vector
if (require.main === module) {
  console.log('Running Poly1305 self-test...');
  
  // RFC 7539 Section 2.5.2 Test Vector
  const testKey = Buffer.from('85d6be7857556d337f4452fe42d506a80103808afb0db2fd4abff6af4149f51b', 'hex');
  const testMsg = Buffer.from('Cryptographic Forum Research Group', 'utf8');
  const expectedTag = 'a8061dc1305136c6c22b8baf0c0127a9';

  try {
    const start = process.hrtime.bigint();
    const tag = poly1305(testMsg, testKey);
    const end = process.hrtime.bigint();
    const tagHex = tag.toString('hex');

    console.log('Generated Tag:', tagHex);
    console.log('Expected Tag: ', expectedTag);
    console.log('Time taken:   ', Number(end - start) / 1000, 'microseconds');

    if (tagHex === expectedTag) {
      console.log('✅ POLY1305 SELF-TEST PASSED!');
    } else {
      console.error('❌ POLY1305 SELF-TEST FAILED: Tag mismatch.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ SELF-TEST ERROR:', error);
    process.exit(1);
  }
}

module.exports = { poly1305 };
