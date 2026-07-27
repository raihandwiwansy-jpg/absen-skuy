// In-memory challenge store for WebAuthn challenges
const challengesMap = new Map<string, string>()

export function setChallenge(key: string, challenge: string) {
  challengesMap.set(key, challenge)
}

export function getChallenge(key: string): string | undefined {
  return challengesMap.get(key)
}

export function deleteChallenge(key: string) {
  challengesMap.delete(key)
}
