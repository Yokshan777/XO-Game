import CreateRoomClient from "./_client";

export const metadata = {
  title: "Create Room — If u can",
  description: "Start a new three-mark Tic-Tac-Toe room and invite a friend.",
};

export default function CreateRoomPage() {
  return <CreateRoomClient />;
}
