import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Star, Shield, Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFavoriteGuards } from "@/hooks/useFavoriteGuards";
import { useNavigate } from "react-router-dom";

export function FavoriteGuardsList() {
  const { favorites, loading, removeFavorite } = useFavoriteGuards();
  const navigate = useNavigate();

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-primary fill-primary" />
          Favorite Guards
        </CardTitle>
        <CardDescription>
          Your preferred guards for quick booking
        </CardDescription>
      </CardHeader>
      <CardContent>
        {favorites.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Heart className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No favorite guards yet</p>
            <p className="text-sm">Save guards you like for easy rebooking</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {favorites.map((fav, index) => (
                <motion.div
                  key={fav.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                    {fav.guard?.avatar_url ? (
                      <img 
                        src={fav.guard.avatar_url} 
                        alt={fav.guard.full_name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-6 h-6" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{fav.guard?.full_name}</p>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                        {fav.guard?.rating?.toFixed(1) || '5.0'}
                      </span>
                      <span>${fav.guard?.hourly_rate}/hr</span>
                      <span className={fav.guard?.is_available ? 'text-success' : 'text-muted-foreground'}>
                        {fav.guard?.is_available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/client/book')}
                      disabled={!fav.guard?.is_available}
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Book
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFavorite(fav.guard_id)}
                    >
                      <Heart className="w-4 h-4 fill-destructive text-destructive" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface FavoriteButtonProps {
  guardId: string;
  size?: 'sm' | 'default';
}

export function FavoriteButton({ guardId, size = 'default' }: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFavoriteGuards();
  const [loading, setLoading] = useState(false);
  const isFav = isFavorite(guardId);

  const handleClick = async () => {
    setLoading(true);
    await toggleFavorite(guardId);
    setLoading(false);
  };

  return (
    <Button
      variant="ghost"
      size={size === 'sm' ? 'icon' : 'default'}
      onClick={handleClick}
      disabled={loading}
      className={size === 'sm' ? 'h-8 w-8' : ''}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Heart 
          className={`w-4 h-4 ${isFav ? 'fill-destructive text-destructive' : ''}`} 
        />
      )}
      {size !== 'sm' && (
        <span className="ml-2">{isFav ? 'Favorited' : 'Add to Favorites'}</span>
      )}
    </Button>
  );
}
