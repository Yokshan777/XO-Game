import JoinRoomClient from "./_client";

export const metadata = {
  title: "Join Room — If u can",
  description: "Enter a 6-character room code to join an open match.",
};

export default function JoinRoomPage() {
  return <JoinRoomClient />;
}
