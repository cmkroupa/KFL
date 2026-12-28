import {redirect} from "next/navigation"

export default function Home() {
  return redirect("/leaderboard?mode=1v1");
}
