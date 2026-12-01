import Link from "next/link";
import { Play } from "lucide-react";
import type { Movie } from "@/lib/types";
export function MovieCard({movie}:{movie:Movie}) {
  return <Link href={`/movie/${movie.id}`} className="movie-card">
    <div className="poster">{movie.posterUrl ? <img src={movie.posterUrl} alt={movie.title}/> : <div className="poster-placeholder">CINEWAVE</div>}
      <span className="play"><Play fill="currentColor" size={20}/></span>
    </div><div className="movie-meta"><strong>{movie.title}</strong><span>{movie.type === "movie" ? "Movie" : "Episode"}</span></div>
  </Link>;
}
