export const START_TIME = 90
export const MAX_ENERGY = 5

export function mkRng(seed) {
  let state = 0

  for (let index = 0; index < seed.length; index += 1) {
    state = ((state << 5) + state) ^ seed.charCodeAt(index)
  }

  state = Math.abs(state) >>> 0

  return () => {
    state += 0x6d2b79f5
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const randomInt = (rng, min, max) => Math.floor(rng() * (max - min + 1)) + min

export function genPuzzle(seed) {
  const rng = mkRng(seed)
  const cells = []

  for (let col = 0; col < 5; col += 1) {
    const op = rng() > 0.5 ? "+" : "-"
    const a = randomInt(rng, 8, 32)
    const b = randomInt(rng, 1, op === "+" ? 25 : a)

    cells.push({
      id: `easy-${col}`,
      question: `${a} ${op} ${b}`,
      answer: op === "+" ? a + b : a - b,
      points: 10,
      difficulty: "easy",
      row: 0,
      col,
    })
  }

  for (let col = 0; col < 5; col += 1) {
    const type = randomInt(rng, 0, 2)
    let question
    let answer

    if (type === 0) {
      const a = randomInt(rng, 2, 12)
      const b = randomInt(rng, 2, 12)
      question = `${a} × ${b}`
      answer = a * b
    } else if (type === 1) {
      const b = randomInt(rng, 2, 9)
      const a = randomInt(rng, 2, 12)
      question = `${a * b} ÷ ${b}`
      answer = a
    } else {
      const a = randomInt(rng, 2, 15)
      const b = randomInt(rng, 2, 9)
      const c = randomInt(rng, 2, 5)
      question = `${a} + ${b} × ${c}`
      answer = a + b * c
    }

    cells.push({
      id: `medium-${col}`,
      question,
      answer,
      points: 20,
      difficulty: "medium",
      row: 1,
      col,
    })
  }

  for (let col = 0; col < 5; col += 1) {
    const type = randomInt(rng, 0, 2)
    let question
    let answer

    if (type === 0) {
      const a = randomInt(rng, 3, 9)
      const b = randomInt(rng, 1, 20)
      question = `${a}² + ${b}`
      answer = a * a + b
    } else if (type === 1) {
      const a = randomInt(rng, 3, 12)
      const b = randomInt(rng, 2, 8)
      const c = randomInt(rng, 2, 9)
      question = `(${a} + ${b}) × ${c}`
      answer = (a + b) * c
    } else {
      const a = randomInt(rng, 5, 11)
      const b = randomInt(rng, 1, 14)
      question = `${a}² - ${b}`
      answer = a * a - b
    }

    cells.push({
      id: `hard-${col}`,
      question,
      answer,
      points: 30,
      difficulty: "hard",
      row: 2,
      col,
    })
  }

  return cells
}

export function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
}

export function createPlayersWithBots(players, bots) {
  return [
    ...players,
    ...bots.map((bot) => ({
      id: bot.id,
      name: bot.name,
      color: bot.color,
      isBot: true,
    })),
  ]
}

export function buildScoreMap(participants) {
  return participants.reduce((scores, participant) => {
    scores[participant.name] = 0
    return scores
  }, {})
}

export function pickFogTarget(puzzle, solvedMap, foggedSet) {
  const candidates = puzzle.filter((cell) => !solvedMap[cell.id] && !foggedSet.has(cell.id))

  if (!candidates.length) {
    return null
  }

  return candidates[Math.floor(Math.random() * candidates.length)]
}

export function getRowMeta(row) {
  if (row === 0) {
    return { label: "Easy", className: "easy", tip: "Warm up with fast arithmetic." }
  }

  if (row === 1) {
    return { label: "Medium", className: "med", tip: "Mix multiplication and division." }
  }

  return { label: "Hard", className: "hard", tip: "High-risk tiles for bigger rewards." }
}
