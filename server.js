const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// Lista de usuarios conectados: { socketId: nombre }
const users = {};

io.on('connection', (socket) => {
  // Registrar usuario con su nombre
  socket.on('register', (username) => {
    const cleanName = String(username).trim().slice(0, 20) || 'Anónimo';
    users[socket.id] = cleanName;
    io.emit('users-list', users);
  });

  // Iniciar llamada hacia otro usuario
  socket.on('call-user', ({ to, offer }) => {
    io.to(to).emit('incoming-call', {
      from: socket.id,
      fromName: users[socket.id] || 'Desconocido',
      offer
    });
  });

  // Aceptar o Sincnorpear la llamada
  socket.on('answer-call', ({ to, answer, mode }) => {
    // mode puede ser 'accept' o 'sincnorp'
    io.to(to).emit('call-answered', {
      from: socket.id,
      answer,
      mode
    });
  });

  // Rechazar llamada
  socket.on('decline-call', ({ to }) => {
    io.to(to).emit('call-declined', { from: socket.id });
  });

  // Candidatos ICE para conectar el audio P2P (WebRTC)
  socket.on('ice-candidate', ({ to, candidate }) => {
    io.to(to).emit('ice-candidate', {
      from: socket.id,
      candidate
    });
  });

  // Colgar llamada activa
  socket.on('hang-up', ({ to }) => {
    io.to(to).emit('call-ended');
  });

  // Desconexión
  socket.on('disconnect', () => {
    delete users[socket.id];
    io.emit('users-list', users);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
