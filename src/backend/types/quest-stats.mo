import Map "mo:core/Map";

module {
  // How often Quest mode has been entered (single player), for the owner's stats window.
  //
  // entries: each Internet Identity player's number of entries.
  // guests:  each guest browser's random anonymous id (made by the browser, kept on the device)
  //          and its number of entries. The number of guest devices is the number of ids.
  public type QuestStatsStore = {
    var entries : Map.Map<Principal, Nat>;
    var guests : Map.Map<Text, Nat>;
  };

  // One signed-in player in the owner's window: the in-game name (or a shortened id when there is none).
  public type QuestStatsPlayer = {
    name : Text;
    entries : Nat;
  };

  public type QuestStats = {
    guestDevices : Nat;
    identityPlayers : Nat;
    players : [QuestStatsPlayer];
  };
};
