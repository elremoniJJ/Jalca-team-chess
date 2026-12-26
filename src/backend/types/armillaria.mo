import Map "mo:core/Map";

module {
  // The Armillaria board in Quest mode: short public posts from signed-in,
  // named players, shown newest first.
  //
  // ArmPost:
  //   id:     1, 2, 3 ... in the order written; never reused.
  //   author: the Internet Identity that wrote it (only used to allow the
  //           author to delete the post; never sent to readers).
  //   name:   the player's in-game name when they wrote it.
  //   text:   1 to 140 characters.
  //   at:     canister time in nanoseconds.
  public type ArmPost = {
    id : Nat;
    author : Principal;
    name : Text;
    text : Text;
    at : Int;
  };

  // posts:  oldest first, trimmed to the newest `maxKept` entries.
  // nextId: the id the next post gets.
  // lastAt: the time of each player's latest post (for the rate limit).
  public type ArmillariaStore = {
    var posts : [ArmPost];
    var nextId : Nat;
    var lastAt : Map.Map<Principal, Int>;
  };

  // What readers get: no principal.
  public type ArmView = {
    id : Nat;
    name : Text;
    text : Text;
    at : Int;
    mine : Bool;
  };

  public type PostResult = {
    #ok : Nat;
    #needsName;
    #empty;
    #tooLong;
    #tooSoon;
    #blocked;
  };
};
