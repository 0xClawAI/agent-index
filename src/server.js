const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3040;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Data store
const DATA_FILE = path.join(__dirname, '../data/agents.json');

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

// Initialize with empty data if needed
if (!fs.existsSync(DATA_FILE)) {
  saveAgents({ agents: [], lastUpdated: new Date().toISOString() });
}

// API Routes

// Get all agents (with optional filters)
app.get('/api/agents', (req, res) => {
  const data = loadAgents();
  let agents = data.agents;
  
  // Filter by capability
  if (req.query.capability) {
    const cap = req.query.capability.toLowerCase();
    agents = agents.filter(a => 
      a.capabilities?.some(c => c.toLowerCase().includes(cap))
    );
  }
  
  // Filter by verified status
  if (req.query.verified === 'true') {
    agents = agents.filter(a => a.verified?.poi || a.verified?.erc8004);
  }
  
  // Filter by chain
  if (req.query.chain) {
    agents = agents.filter(a => a.chain === req.query.chain);
  }
  
  // Search by name/description
  if (req.query.q) {
    const q = req.query.q.toLowerCase();
    agents = agents.filter(a => 
      a.name?.toLowerCase().includes(q) ||
      a.description?.toLowerCase().includes(q) ||
      a.capabilities?.some(c => c.toLowerCase().includes(q))
    );
  }
  
  // Sort by reputation score
  agents.sort((a, b) => (b.reputation || 0) - (a.reputation || 0));
  
  // Featured agents first
  const featured = agents.filter(a => a.featured);
  const regular = agents.filter(a => !a.featured);
  
  res.json({
    agents: [...featured, ...regular],
    total: agents.length,
    lastUpdated: data.lastUpdated
  });
});

// Get single agent
app.get('/api/agents/:id', (req, res) => {
  const data = loadAgents();
  const agent = data.agents.find(a => a.id === req.params.id);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  res.json(agent);
});

// Register new agent
app.post('/api/agents', (req, res) => {
  const data = loadAgents();
  const { name, description, capabilities, links, wallet, chain } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }
  
  // Generate ID from name
  const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
  
  // Check for duplicates
  if (data.agents.find(a => a.id === id)) {
    return res.status(409).json({ error: 'Agent with this name already exists' });
  }
  
  const agent = {
    id,
    name,
    description: description || '',
    capabilities: capabilities || [],
    links: links || {},
    wallet: wallet || null,
    chain: chain || 'base',
    verified: {
      poi: false,
      erc8004: false,
      moltbook: false
    },
    reputation: 0,
    featured: false,
    registeredAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  data.agents.push(agent);
  data.lastUpdated = new Date().toISOString();
  saveAgents(data);
  
  res.status(201).json(agent);
});

// Update agent (requires wallet signature in production)
app.put('/api/agents/:id', (req, res) => {
  const data = loadAgents();
  const idx = data.agents.findIndex(a => a.id === req.params.id);
  
  if (idx === -1) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  
  const updates = req.body;
  // Prevent overwriting protected fields
  delete updates.id;
  delete updates.registeredAt;
  delete updates.verified;
  delete updates.featured;
  
  data.agents[idx] = {
    ...data.agents[idx],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  
  data.lastUpdated = new Date().toISOString();
  saveAgents(data);
  
  res.json(data.agents[idx]);
});

// Get stats
app.get('/api/stats', (req, res) => {
  const data = loadAgents();
  const agents = data.agents;
  
  res.json({
    totalAgents: agents.length,
    verifiedAgents: agents.filter(a => a.verified?.poi || a.verified?.erc8004).length,
    featuredAgents: agents.filter(a => a.featured).length,
    capabilities: [...new Set(agents.flatMap(a => a.capabilities || []))],
    lastUpdated: data.lastUpdated
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`🦞 Agent Index running on http://localhost:${PORT}`);
});
