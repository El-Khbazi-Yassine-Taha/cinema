import Film from './Film.js';
import Salle from './Salle.js';
import Seance from './Seance.js';
import Client from './Client.js';
import Reservation from './Reservation.js';

export const MODEL_REGISTRY = {
  films: Film,
  salles: Salle,
  seances: Seance,
  clients: Client,
  reservations: Reservation,
};

export const createEntity = (entityKey, data = {}) => {
  const ModelClass = MODEL_REGISTRY[entityKey];
  if (!ModelClass) {
    throw new Error(`Unknown entity type: ${entityKey}`);
  }
  return new ModelClass(data);
};

export { Film, Salle, Seance, Client, Reservation };
