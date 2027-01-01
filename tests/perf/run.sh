#!/bin/sh
set -e
cd "$(dirname "$0")/../.."
node --expose-gc tests/perf/run.js
