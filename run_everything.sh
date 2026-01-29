#!/bin/bash
set -e

echo "=== FXswap Tenderly Web3 Action Setup ==="

# 1. Install dependencies
echo ""
echo "--- Installing dependencies ---"
cd fxswap-read
npm install
npm install --save-dev @tenderly/actions-test
cd ..

# 2. Build the project
echo ""
echo "--- Building the project ---"
tenderly actions build

# 3. Deploy the action
echo ""
echo "--- Deploying the action ---"
tenderly actions deploy

echo ""
echo "=== Done ==="
echo "View execution logs in Tenderly Dashboard under Actions → Executions."
