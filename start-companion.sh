#!/usr/bin/env bash

echo "========================================================"
echo "      Starting Discord Rich Presence Companion          "
echo "========================================================"

if command -v node >/dev/null 2>&1; then
    echo "Starting Node.js Companion Bridge..."
    node companion/server.js
elif command -v python3 >/dev/null 2>&1; then
    echo "Starting Python Companion Bridge..."
    python3 companion/server.py
else
    echo "ERROR: Neither Node.js nor Python was found on your system!"
    echo "Please install Node.js or Python to run the companion bridge."
    exit 1
fi
