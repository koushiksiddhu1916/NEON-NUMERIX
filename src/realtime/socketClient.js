import { io } from "socket.io-client"

let socketInstance

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io({
      autoConnect: true,
      transports: ["websocket", "polling"],
    })
  }

  return socketInstance
}
