#!/usr/bin/env node

/**
 * Ralph Loop - Autonomous agent retry until success
 * 
 * Usage: node ralph-loop.js --agent=codex --task="fix the bug" --max=5
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2).reduce((acc, arg) => {
  const [key, ...values] = arg.replace('--', '').split('=');
  acc[key] = values.join('=');
  return acc;
}, {});

const agentId = args.agent || args.a;
const task = args.task || args.t;
const maxAttempts = parseInt(args.max || args.m || '5');
const verbose = args.verbose || args.v;

if (!agentId || !task) {
  console.error('Usage: ralph-loop --agent=<id> --task="<task>" [--max=5]');
  console.error('Example: ralph-loop --agent=codex --task="Fix auth bug" --max=3');
  process.exit(1);
}

const CONFIG_PATH = path.join(process.env.HOME || '', '.openclaw', 'config.json');

function log(msg) {
  if (verbose) console.log(`[Ralph] ${msg}`);
}

async function callOpenClawAPI(method, params = {}) {
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  const gatewayUrl = config.gatewayUrl || 'http://localhost:3000';
  
  const response = await fetch(`${gatewayUrl}/api/sessions/spawn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId,
      mode: 'run',
      task: params.task,
      timeoutSeconds: 300
    })
  });
  
  return response.json();
}

async function runRalphLoop() {
  let attempts = 0;
  let lastError = '';
  
  console.log(`🤖 Ralph Loop starting: ${task}`);
  console.log(`   Agent: ${agentId}`);
  console.log(`   Max attempts: ${maxAttempts}\n`);
  
  while (attempts < maxAttempts) {
    attempts++;
    const attemptContext = attempts > 1 
      ? `${task}\n\n⚠️ Previous attempt failed:\n${lastError}\n\nPlease fix and try again.`
      : task;
    
    console.log(`📍 Attempt ${attempts}/${maxAttempts}...`);
    
    try {
      // Spawn sub-agent via sessions_spawn
      const result = await callOpenClawAPI('spawn', { task: attemptContext });
      
      if (result.success) {
        console.log(`\n✅ Success on attempt ${attempts}!`);
        console.log(`   Result: ${result.summary || 'Task completed'}`);
        return { success: true, attempts, result };
      }
      
      lastError = result.error || result.message || 'Unknown error';
      console.log(`   ❌ Failed: ${lastError}`);
      
    } catch (err) {
      lastError = err.message;
      console.log(`   ❌ Error: ${lastError}`);
    }
    
    if (attempts < maxAttempts) {
      console.log(`   🔄 Retrying...\n`);
      await new Promise(r => setTimeout(r, 2000)); // Brief pause
    }
  }
  
  console.log(`\n❌ Failed after ${maxAttempts} attempts`);
  console.log(`   Last error: ${lastError}`);
  
  return { success: false, attempts, error: lastError };
}

// Run if called directly
if (require.main === module) {
  runRalphLoop()
    .then(result => {
      process.exit(result.success ? 0 : 1);
    })
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { runRalphLoop };
