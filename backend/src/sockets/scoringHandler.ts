import { Server, Socket } from 'socket.io';
import Match from '../models/Match';

export const registerScoringHandlers = (io: Server, socket: Socket) => {
  // Join a specific match room
  socket.on('joinMatch', (matchId: string) => {
    socket.join(matchId);
    console.log(`Client ${socket.id} joined match: ${matchId}`);
  });

  // Handle score updates from the scorer
  socket.on('updateScore', async ({ matchId, scorecard }) => {
    try {
      // Broadcast the update immediately to everyone in the room to minimize latency
      socket.to(matchId).emit('scoreUpdated', scorecard);

      // Persist to database asynchronously
      await Match.findByIdAndUpdate(matchId, { scorecard });
    } catch (error) {
      console.error('Error updating score:', error);
    }
  });
};
