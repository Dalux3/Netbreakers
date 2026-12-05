export interface LeagueDef {
  id: number;
  name: string;
  arena: string;
  bestOf: 1 | 3;
}

export const LEAGUES: readonly LeagueDef[] = [
  { id: 1, name: 'Schoolyard Cup', arena: 'gym', bestOf: 1 },
  { id: 2, name: 'District League', arena: 'city', bestOf: 1 },
  { id: 3, name: 'Regional Open', arena: 'rooftop', bestOf: 3 },
  { id: 4, name: 'National Arena', arena: 'grand', bestOf: 3 },
  { id: 5, name: 'Legends Circuit', arena: 'temple', bestOf: 3 },
];
