with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

marker = '// 🏆 PIECE 7: GAMES 45-50 (COMPLETE 50-GAME LINEUP)'
if marker in srv:
    srv = srv.split('// ============================================================================\n' + marker)

part1_code = r"""
// ============================================================================
// 🧠 PIECE 7A: PSYCHOLOGICAL & BLUFF GAMES TAP HANDLERS (45-50)
// ============================================================================
io.on('connection', (socket) => {
  socket.on('pyArcadeTap', ({ action, value }) => {
    const srvId = socket.activeServerId, sender = socket.username || 'Player', st = srvId ? liveArcade.get(srvId) : null;
    if (!srvId || !st) return;

    if (action === 'sosPick' && st.type === 'splitorsteal') {
      if (socket.id !== st.pA.id && socket.id !== st.pB.id) return;
      st.choices[socket.id] = String(value);
      socket.emit('message', { username: "Sammu's Bot", text: `🤫 You locked in **${value}**! Waiting for opponent...`, _serverId: srvId });
      if (st.choices[st.pA.id] && st.choices[st.pB.id]) {
        const cA = st.choices[st.pA.id], cB = st.choices[st.pB.id];
        endArcade(srvId);
        let resMsg = '';
        if (cA === 'SPLIT' && cB === 'SPLIT') {
          if (typeof addCoins === 'function') { addCoins(st.pA.username, 150); addCoins(st.pB.username, 150); }
          resMsg = `🤝🤝 **BOTH SPLIT!** **${st.pA.username}** & **${st.pB.username}** each win **+150🪙**!`;
        } else if (cA === 'STEAL' && cB === 'SPLIT') {
          if (typeof addCoins === 'function') addCoins(st.pA.username, 300);
          resMsg = `🗡️💔 **BETRAYAL!** **${st.pA.username}** STOLE all **+300🪙** while **${st.pB.username}** chose Split!`;
        } else if (cA === 'SPLIT' && cB === 'STEAL') {
          if (typeof addCoins === 'function') addCoins(st.pB.username, 300);
          resMsg = `🗡️💔 **BETRAYAL!** **${st.pB.username}** STOLE all **+300🪙** while **${st.pA.username}** chose Split!`;
        } else {
          resMsg = `💥🤡 **DOUBLE GREED!** Both **${st.pA.username}** & **${st.pB.username}** chose STEAL — **0🪙**!`;
        }
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: resMsg, _serverId: srvId });
      }
    } else if (action === 'auctionBid' && st.type === 'auction') {
      const bid = Math.max(0, Math.min(1000, parseInt(value, 10) || 0));
      st.bids.set(sender, bid);
      socket.emit('message', { username: "Sammu's Bot", text: `🔨 Your secret bid of **${bid}🪙** is locked!`, _serverId: srvId });
    } else if (action === 'squidRun' && st.type === 'squidlight') {
      if (st.dead.has(sender)) return;
      if (!st.green) {
        st.dead.add(sender);
        if (typeof addCoins === 'function') addCoins(sender, -40);
        return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🔴💥 **CAUGHT MOVING!** **${sender}** moved on RED LIGHT (-40🪙)!`, _serverId: srvId });
      }
      const dist = (st.pos.get(sender) || 0) + 15;
      st.pos.set(sender, dist);
      if (dist >= 100) {
        endArcade(srvId);
        if (typeof addCoins === 'function') addCoins(sender, 200);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🏁🏆 **${sender}** crossed **100m** first and won **+200🪙**!`, _serverId: srvId });
      } else {
        socket.emit('pyArcadeSync', { type: 'squidlight', green: st.green, dist, _serverId: srvId });
      }
    } else if (action === 'sabotageAct' && st.type === 'sabotage' && socket.id === st.target.id) {
      endArcade(srvId);
      const choice = String(value);
      const victim = choice === 'PULL' ? st.target : st.passer;
      const winner = choice === 'PULL' ? st.passer : st.target;
      if (st.loaded) {
        if (typeof addCoins === 'function') { addCoins(victim.username, -80); addCoins(winner.username, 160); }
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `💥🔫 **IT WAS LOADED!** **${winner.username}** wins **+160🪙**!`, _serverId: srvId });
      } else {
        if (typeof addCoins === 'function') { addCoins(victim.username, 160); addCoins(winner.username, -50); }
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `😮‍💨 *CLICK!* **IT WAS EMPTY!** **${victim.username}** survived and won **+160🪙**!`, _serverId: srvId });
      }
    } else if (action === 'liarAction' && st.type === 'liarsdice') {
      if (value === 'CALL') {
        endArcade(srvId);
        const total = st.allDice.filter(d => d === st.bidFace).length;
        const winner = total < st.bidQty ? sender : st.lastBidder;
        if (typeof addCoins === 'function') addCoins(winner, 160);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🚨🎲 **LIAR CALLED BY ${sender}!** Bid: **${st.bidQty}× [${st.bidFace}]** | Actual: **${total}** -> 🏆 **${winner}** (+160🪙)!`, _serverId: srvId });
      } else if (value === 'RAISE') {
        st.bidQty++; st.lastBidder = sender;
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎲 **${sender}** raised bid to **${st.bidQty}× [${st.bidFace}]**!`, _serverId: srvId });
        io.to(srvId).emit('pyArcadeSync', { type: 'liarsdice', bidQty: st.bidQty, bidFace: st.bidFace, lastBidder: sender, _serverId: srvId });
      }
    } else if (action === 'virusShake' && st.type === 'virus') {
      const targetName = String(value);
      if (targetName === sender || st.shaken.has(sender)) return;
      st.shaken.add(sender);
      if (targetName === st.patientZero || st.infected.has(targetName)) st.infected.add(sender);
      else if (typeof addCoins === 'function') addCoins(sender, 80);
      socket.emit('message', { username: "Sammu's Bot", text: `🤝 Shook hands with **${targetName}**! Wait for lab scan...`, _serverId: srvId });
    }
  });
});
"""

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv.rstrip() + '\n\n' + part1_code)

print("✅ Part 1/3 Done!")
