const palette = [
  '#f97316',
  '#10b981',
  '#3b82f6',
  '#ec4899',
  '#a855f7',
  '#eab308',
  '#14b8a6',
  '#ef4444',
  '#8b5cf6',
  '#0ea5e9',
];

// Track color assignments per room to ensure uniqueness
const roomColorAssignments = {};

const hashString = (value = '') => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0; // Convert to 32bit int
  }
  return Math.abs(hash);
};

// Get a unique color for a user in a room
export const getUserColor = (socketId = '', roomId = 'default') => {
  if (!roomId) roomId = 'default';
  
  // Initialize room assignments if needed
  if (!roomColorAssignments[roomId]) {
    roomColorAssignments[roomId] = {};
  }
  
  const assignments = roomColorAssignments[roomId];
  
  // If user already has a color assigned, return it
  if (assignments[socketId]) {
    return assignments[socketId];
  }
  
  // Find an available color
  const usedColors = new Set(Object.values(assignments));
  let availableColor = null;
  
  // Try to find an unused color
  for (const color of palette) {
    if (!usedColors.has(color)) {
      availableColor = color;
      break;
    }
  }
  
  // If all colors are used, use hash-based assignment but ensure it's different from others
  if (!availableColor) {
    const hash = hashString(socketId);
    let attempts = 0;
    let color = palette[hash % palette.length];
    
    // If color is already used, try next colors in sequence
    while (usedColors.has(color) && attempts < palette.length) {
      color = palette[(hash + attempts) % palette.length];
      attempts++;
    }
    availableColor = color;
  }
  
  // Assign the color to this user
  assignments[socketId] = availableColor;
  
  return availableColor;
};

// Clean up color assignments when user leaves
export const removeUserColor = (socketId = '', roomId = 'default') => {
  if (!roomId) roomId = 'default';
  if (roomColorAssignments[roomId]) {
    delete roomColorAssignments[roomId][socketId];
  }
};

export default getUserColor;

