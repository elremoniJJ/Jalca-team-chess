import DiseaseTypes "../types/disease";

// Read-only view of the pieces carrying a Hex disease, for the board.
mixin (diseaseStore : DiseaseTypes.DiseaseStore) {
  public query func getDiseasedPieces() : async [DiseaseTypes.DiseasedPiece] {
    diseaseStore.items;
  };
};
