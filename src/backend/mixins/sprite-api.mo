import Map "mo:core/Map";
import Runtime "mo:core/Runtime";

import Types "../types/chess-game";

// Player sprites: the picture each player chose to stand for them in the
// roster. Kept in memory only (a few bytes per player): clients send their
// choice again whenever they open the game, so an upgrade loses nothing that
// matters.
mixin (
  rosterBindings : Types.RosterBindingStore,
  sprites : Map.Map<Text, Text>,
) {
  public shared ({ caller }) func setSprite(
    principal : Types.PseudoPrincipal,
    sprite : Text,
  ) : async () {
    // A player signed in with an Internet Identity can only change their own.
    switch (rosterBindings.items.get(principal)) {
      case (?binding) {
        if (binding.principal != caller) {
          Runtime.trap("This player is signed in with a different Internet Identity account");
        };
      };
      case null {};
    };
    // Short lowercase names only, and a ceiling on how many are kept.
    if (sprite.size() == 0 or sprite.size() > 16) { return };
    for (c in sprite.chars()) {
      if (c < 'a' or c > 'z') { return };
    };
    if (sprites.size() >= 5000 and sprites.get(principal) == null) { return };
    sprites.add(principal, sprite);
  };

  public query func getSprites() : async [(Text, Text)] {
    sprites.entries().toArray();
  };
};
