import React, { useState, useEffect } from "react";

// 生成 256 位選手
const generatePlayers = () => {
  const communities = [
    "和美面前","和美柑井","鹿港福智","彰化長樂","彰化安溪","彰化阿夷","彰基青年會","大村擺塘",
    "大村貢旗","花壇橋頭","大村村上","芬園竹林","福興外中","福興三和","秀水金陵","員林愛加倍",
    "永靖承恩","員林福智","埔鹽埔鹽","溪湖中竹","埔鹽太平","田尾豐田","二水復興","溪州長青協會",
    "田中舊街","北斗螺陽","田中聖心","芳苑三合","芳苑頂廍","竹塘田頭","大城東港","竹塘竹塘"
  ];

  const players = [];
  communities.forEach((community) => {
    for (let i = 1; i <= 8; i++) {
      players.push(`${community}-${i}`);
    }
  });

  return players;
};

// 洗牌
const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// 分配初賽-1 和初賽-2，每社區各 4 人
const distributePlayersToPrelims = (allPlayers) => {
  const round1Players = [];
  const round2Players = [];

  const playersByCommunity = {};
  allPlayers.forEach(p => {
    const community = p.split("-")[0];
    if (!playersByCommunity[community]) playersByCommunity[community] = [];
    playersByCommunity[community].push(p);
  });

  Object.values(playersByCommunity).forEach(players => {
    round1Players.push(...players.slice(0, 4));
    round2Players.push(...players.slice(4, 8));
  });

  return [round1Players, round2Players];
};

// 按社區循環分配桌次，避免同社區同桌
const groupTablesCompletelyByCommunity = (players, tableSize = 4, maxTables = 32) => {
  const tables = Array.from({ length: maxTables }, () => []);

  const playersByCommunity = {};
  players.forEach(p => {
    const community = p.split("-")[0];
    if (!playersByCommunity[community]) playersByCommunity[community] = [];
    playersByCommunity[community].push(p);
  });

  const communities = Object.keys(playersByCommunity);

  communities.forEach(comm => {
    const commPlayers = playersByCommunity[comm];
    commPlayers.forEach(player => {
      let placed = false;
      for (let i = 0; i < tables.length; i++) {
        const table = tables[i];
        if (!table.find(p => p.split("-")[0] === comm) && table.length < tableSize) {
          table.push(player);
          placed = true;
          break;
        }
      }
      if (!placed) {
        for (let table of tables) {
          if (table.length < tableSize) {
            table.push(player);
            break;
          }
        }
      }
    });
  });

  return tables.filter(t => t.length > 0);
};

// 複賽桌次生成
const generateR64 = (round1Winners, round2Winners) => {
  const tables = [];
  for (let i = 0; i < 32; i++) {
    const table = [
      round1Winners[i*2],
      round1Winners[i*2 + 1],
      round2Winners[i*2],
      round2Winners[i*2 + 1],
    ].filter(Boolean);
    tables.push(table);
  }
  return tables;
};

// 下一輪桌次生成
const generateNextRoundFromWinners = (winners, size=4) => {
  const tables = [];
  for (let i = 0; i < winners.length; i += size) {
    tables.push(winners.slice(i, i + size));
  }
  return tables;
};

export default function App() {
  const allPlayers = generatePlayers();
  const [round1Players, round2Players] = distributePlayersToPrelims(allPlayers);

  const [round1Tables, setRound1Tables] = useState(
    groupTablesCompletelyByCommunity(shuffleArray(round1Players))
  );
  const [round2Tables, setRound2Tables] = useState(
    groupTablesCompletelyByCommunity(shuffleArray(round2Players))
  );

  const [currentTables, setCurrentTables] = useState([]);
  const [tableWinners, setTableWinners] = useState({});
  const [currentRoundName, setCurrentRoundName] = useState("初賽-1");
  const [round1Winners, setRound1Winners] = useState([]);
  const [round2Winners, setRound2Winners] = useState([]);
  const [finalRanks, setFinalRanks] = useState({});
  const [history, setHistory] = useState([]);

  useEffect(() => {
    setCurrentTables(round1Tables);
  }, []);

  const handleWinner = (tableIndex, player) => {
    if (currentRoundName === "決賽") {
      setFinalRanks((prev) => {
        if (prev[player]) {
          const newState = { ...prev };
          delete newState[player];
          return newState;
        } else {
          if (Object.keys(prev).length >= 4) return prev;
          return { ...prev, [player]: Object.keys(prev).length + 1 };
        }
      });
      return;
    }

    setTableWinners((prev) => {
      if (prev[tableIndex] === player) {
        const newState = { ...prev };
        delete newState[tableIndex];
        return newState;
      }
      return { ...prev, [tableIndex]: player };
    });
  };

  const generateNextRound = () => {
    if (currentRoundName === "決賽") return;

    const winners = Object.values(tableWinners);
    if (winners.length !== currentTables.filter(t => t.length > 0).length) {
      alert("請每桌選擇一位勝者");
      return;
    }

    setHistory((prev) => [...prev, {
      tables: currentTables,
      winners: tableWinners,
      roundName: currentRoundName,
      round1Winners,
      round2Winners,
      finalRanks
    }]);

    if (currentRoundName === "初賽-1") {
      setRound1Winners(winners);
      if (round2Winners.length === 32) {
        setCurrentTables(generateR64(winners, round2Winners).filter(t => t.length > 0));
        setCurrentRoundName("複賽");
      } else {
        setCurrentTables(round2Tables);
        setCurrentRoundName("初賽-2");
      }
    } else if (currentRoundName === "初賽-2") {
      setRound2Winners(winners);
      if (round1Winners.length === 32) {
        setCurrentTables(generateR64(round1Winners, winners).filter(t => t.length > 0));
        setCurrentRoundName("複賽");
      } else {
        setCurrentTables(round1Tables);
        setCurrentRoundName("初賽-1");
      }
    } else if (currentRoundName === "複賽") {
      const nextTables = generateNextRoundFromWinners(winners).filter(t => t.length > 0);
      setCurrentTables(nextTables);
      setCurrentRoundName("準決賽");
    } else if (currentRoundName === "準決賽") {
      const nextTables = generateNextRoundFromWinners(winners).filter(t => t.length > 0);
      setCurrentTables(nextTables);
      setCurrentRoundName("決賽");
    }

    setTableWinners({});
  };

  const goBack = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setCurrentTables(last.tables);
    setTableWinners(last.winners);
    setCurrentRoundName(last.roundName);
    setRound1Winners(last.round1Winners);
    setRound2Winners(last.round2Winners);
    setFinalRanks(last.finalRanks);
    setHistory((prev) => prev.slice(0, prev.length - 1));
  };

  const switchStage = (stage) => {
    switch(stage) {
      case "初賽-1": setCurrentTables(round1Tables); break;
      case "初賽-2": setCurrentTables(round2Tables); break;
      case "複賽": 
        if (round1Winners.length === 32 && round2Winners.length === 32) {
          setCurrentTables(generateR64(round1Winners, round2Winners).filter(t => t.length > 0));
        } else {
          alert("請先完成初賽-1和初賽-2");
          return;
        }
        break;
      case "準決賽":
        alert("請先完成複賽勝者選擇");
        return;
      case "決賽":
        alert("請先完成準決賽勝者選擇");
        return;
      default: return;
    }
    setCurrentRoundName(stage);
    setTableWinners({});
  };

  const renderTables = (tables) => {
    return tables.map((table, index) => {
      if (!table || table.length === 0) return null;
      return (
        <div key={index} style={{ border: "1px solid black", margin: "10px", padding: "10px" }}>
          <h3>桌次 {index + 1}</h3>
          {table.map((player) => {
            const isSelected = currentRoundName === "決賽" ? finalRanks[player] : tableWinners[index] === player;
            const rankLabel = currentRoundName === "決賽" && finalRanks[player] ? `(${finalRanks[player]})` : "";
            return (
              <button
                key={player}
                onClick={() => handleWinner(index, player)}
                style={{ margin: "3px", padding: "5px", backgroundColor: isSelected ? "#90ee90" : "#eee" }}
              >
                {player} {rankLabel}
              </button>
            );
          })}
        </div>
      );
    });
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>256 人單淘汰賽程晉級系統</h1>

      <div style={{ marginBottom: "20px" }}>
        {["初賽-1","初賽-2","複賽","準決賽","決賽"].map(stage => (
          <button key={stage} onClick={() => switchStage(stage)} style={{ marginRight: "10px" }}>{stage}</button>
        ))}
        <button onClick={goBack} style={{ backgroundColor: "#f08080", color: "#fff" }}>返回上輪</button>
      </div>

      <h2>{currentRoundName}</h2>
      {currentTables.length > 0 ? renderTables(currentTables) : null}

      {currentRoundName !== "決賽" && currentTables.length > 0 && (
        <>
          <h2>本輪勝者 ({Object.values(tableWinners).length})</h2>
          <ul>
            {Object.values(tableWinners).map((player) => (
              <li key={player}>{player}</li>
            ))}
          </ul>

          <button onClick={generateNextRound} style={{ marginTop: "20px", padding: "10px 20px" }}>
            生成下一輪桌次
          </button>
        </>
      )}

      {currentRoundName === "決賽" && Object.keys(finalRanks).length === 4 && (
        <div style={{ marginTop: "20px" }}>
          <h2>🏆 冠亞季殿軍</h2>
          <ol>
            {Object.entries(finalRanks)
              .sort((a,b) => a[1]-b[1])
              .map(([player, rank]) => (
                <li key={player}>{player} (名次 {rank})</li>
              ))
            }
          </ol>
        </div>
      )}
    </div>
  );
}
