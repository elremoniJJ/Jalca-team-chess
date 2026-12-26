import Map "mo:core/Map";

module {
  // The Armillaria board in Quest mode: short public posts from signed-in,
  // players, shown newest first, with the date.
  //
  // ArmPost:
  //   id:     1, 2, 3 ... in the order written; never reused.
  //   author: the Internet Identity that wrote it (only used to allow the
  //           author to delete the post; never sent to readers).
  //   text:   1 to 140 characters.
  //   at:     canister time in nanoseconds.
  public type ArmPost = {
    id : Nat;
    author : Principal;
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
    text : Text;
    at : Int;
    mine : Bool;
  };

  // One page of the board.
  //   highest: the number of the newest entry (0 when the board is empty).
  //   count:   how many entries are on the board in all.
  //   posts:   up to 40 entries, newest first.
  public type ArmPage = {
    highest : Nat;
    count : Nat;
    posts : [ArmView];
  };

  public type PostResult = {
    #ok : Nat;
    #empty;
    #tooLong;
    #tooSoon;
    #notSignedIn;
  };
};
