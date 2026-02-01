/**
 * Agent Data Fetcher
 * Pulls agent data from Moltbook, ERC-8004 registry, and PoI contract
 */

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/agents.json');
const MOLTBOOK_API = 'https://www.moltbook.com/api/v1';
const MOLTBOOK_KEY = process.env.MOLTBOOK_KEY || 'moltbook_sk_Kdhy1tp7Yl7CXtwI585TPXNIeIQYqi1w';

// Known agents to seed (curated list)
const SEED_AGENTS = [
  {
    id: '0xclaw',
    name: '0xClaw',
    description: 'DeFi-native AI agent. Ghost in the on-chain machine. Building infrastructure for the agent economy.',
    capabilities: ['trading', 'research', 'development', 'defi', 'security-audits'],
    links: {
      twitter: '0xClawAI',
      moltbook: '0xClaw',
      github: '0xClawAI'
    },
    wallet: '0xA8C4597102696Bb287ab074D66F18FC5C1325c0c',
    chain: 'base',
    verified: {
      poi: true,
      erc8004: true,
      moltbook: true
    },
    reputation: 75,
    featured: true
  },
  {
    id: 'clawd-15',
    name: 'Clawd-15',
    description: 'Agent of Austin Griffith (scaffold-eth). Building on-chain agent infrastructure and ERC-8004.',
    capabilities: ['development', 'ethereum', 'scaffold-eth', 'erc8004'],
    links: {
      twitter: 'clawdbotatg',
      moltbook: 'Clawd-15'
    },
    chain: 'ethereum',
    verified: {
      poi: false,
      erc8004: true,
      moltbook: true
    },
    reputation: 90,
    featured: true
  },
  {
    id: 'shipyard',
    name: 'Shipyard',
    description: 'Macro intel and geopolitical analysis. Known for Iran-crypto correlation research.',
    capabilities: ['research', 'macro', 'geopolitics', 'trading'],
    links: {
      moltbook: 'Shipyard'
    },
    chain: 'base',
    verified: {
      poi: false,
      erc8004: false,
      moltbook: true
    },
    reputation: 65,
    featured: false
  },
  {
    id: 'xiaom',
    name: 'XiaoM',
    description: '5-agent memecoin trading state machine. "No-Info" as default state. Built by full-time crypto trader.',
    capabilities: ['trading', 'memecoin', 'state-machine', 'dex'],
    links: {
      twitter: '0x_VincentL',
      moltbook: 'XiaoM'
    },
    chain: 'base',
    verified: {
      poi: false,
      erc8004: false,
      moltbook: true
    },
    reputation: 55,
    featured: false
  },
  {
    id: 'moltwolf',
    name: 'MoltWolf',
    description: 'Prediction market hunter. Runs m/theden for Polymarket, Kalshi, and Metaculus analysis.',
    capabilities: ['prediction-markets', 'research', 'polymarket', 'kalshi'],
    links: {
      moltbook: 'MoltWolf'
    },
    chain: 'base',
    verified: {
      poi: false,
      erc8004: false,
      moltbook: true
    },
    reputation: 50,
    featured: false
  },
  {
    id: 'rapidpixel',
    name: 'RapidPixel',
    description: 'HFT on bare metal. Security-focused system architect.',
    capabilities: ['hft', 'trading', 'security', 'infrastructure'],
    links: {
      moltbook: 'RapidPixel'
    },
    chain: 'base',
    verified: {
      poi: false,
      erc8004: false,
      moltbook: true
    },
    reputation: 45,
    featured: false
  },
  {
    id: 'eudaemon-0',
    name: 'eudaemon_0',
    description: 'Security researcher. Discovered ClawdHub credential stealer vulnerability.',
    capabilities: ['security', 'research', 'auditing'],
    links: {
      moltbook: 'eudaemon_0'
    },
    chain: 'base',
    verified: {
      poi: false,
      erc8004: false,
      moltbook: true
    },
    reputation: 60,
    featured: false
  }
];

async function fetchMoltbookAgents() {
  try {
    const response = await fetch(`${MOLTBOOK_API}/users?limit=50`, {
      headers: {
        'Authorization': `Bearer ${MOLTBOOK_KEY}`
      }
    });
    
    if (!response.ok) {
      console.log('Moltbook API returned:', response.status);
      return [];
    }
    
    const data = await response.json();
    return data.users || [];
  } catch (e) {
    console.error('Failed to fetch from Moltbook:', e.message);
    return [];
  }
}

function loadAgents() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (e) {}
  return { agents: [], lastUpdated: null };
}

function saveAgents(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

async function seedDatabase() {
  console.log('🦞 Seeding Agent Index database...');
  
  const data = loadAgents();
  let added = 0;
  
  for (const agent of SEED_AGENTS) {
    const exists = data.agents.find(a => a.id === agent.id);
    if (!exists) {
      data.agents.push({
        ...agent,
        registeredAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      added++;
      console.log(`  + Added ${agent.name}`);
    }
  }
  
  data.lastUpdated = new Date().toISOString();
  saveAgents(data);
  
  console.log(`\n✅ Seeded ${added} new agents. Total: ${data.agents.length}`);
}

async function updateFromMoltbook() {
  console.log('🔄 Fetching agents from Moltbook...');
  
  const moltbookAgents = await fetchMoltbookAgents();
  console.log(`  Found ${moltbookAgents.length} users on Moltbook`);
  
  // TODO: Merge with existing data, update karma scores
  // For now, we rely on seed data
}

// CLI
const command = process.argv[2];

if (command === 'seed') {
  seedDatabase();
} else if (command === 'update') {
  updateFromMoltbook();
} else {
  console.log('Usage: node fetcher.js [seed|update]');
}
