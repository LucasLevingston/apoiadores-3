// Serviço para gerenciar histórico de eventos
// Registra todas as ações realizadas em eventos com timestamps e geolocalização

// Tipos de ações no histórico
export const HISTORY_ACTION_TYPES = {
  EVENT_CREATED: 'event_created',
  EVENT_UPDATED: 'event_updated', 
  EVENT_DELETED: 'event_deleted',
  STATUS_CHANGED: 'status_changed',
  PARTICIPATION_CONFIRMED: 'participation_confirmed',
  PARTICIPATION_CANCELLED: 'participation_cancelled',
  ARRIVAL_CONFIRMED: 'arrival_confirmed',
  LOCATION_VERIFIED: 'location_verified',
  COMPANIONS_UPDATED: 'companions_updated'
};

// Status de verificação de localização
export const LOCATION_VERIFICATION_STATUS = {
  VERIFIED: 'verified',
  FAILED: 'failed',
  NOT_REQUIRED: 'not_required',
  PENDING: 'pending'
};

class EventHistoryService {
  constructor() {
    this.histories = new Map(); // eventId -> array de histórico
    this.loadHistoriesFromStorage();
  }

  // Carrega históricos do localStorage
  loadHistoriesFromStorage() {
    try {
      const stored = localStorage.getItem('eventHistories');
      if (stored) {
        const data = JSON.parse(stored);
        this.histories = new Map(Object.entries(data));
      }
    } catch (error) {
      console.error('Erro ao carregar históricos:', error);
      this.histories = new Map();
    }
  }

  // Salva históricos no localStorage
  saveHistoriesToStorage() {
    try {
      const data = Object.fromEntries(this.histories);
      localStorage.setItem('eventHistories', JSON.stringify(data));
    } catch (error) {
      console.error('Erro ao salvar históricos:', error);
    }
  }

  // Adiciona uma entrada no histórico
  addHistoryEntry(eventId, action) {
    const entry = {
      id: this.generateId(),
      eventId,
      actionType: action.type,
      timestamp: new Date().toISOString(),
      userId: action.userId || 'system',
      userName: action.userName || 'Sistema',
      description: action.description,
      details: action.details || {},
      location: action.location || null,
      locationVerification: action.locationVerification || LOCATION_VERIFICATION_STATUS.NOT_REQUIRED
    };

    if (!this.histories.has(eventId)) {
      this.histories.set(eventId, []);
    }

    this.histories.get(eventId).push(entry);
    this.saveHistoriesToStorage();

    return entry;
  }

  // Registra criação de evento
  recordEventCreated(eventId, userId, userName, eventDetails) {
    return this.addHistoryEntry(eventId, {
      type: HISTORY_ACTION_TYPES.EVENT_CREATED,
      userId,
      userName,
      description: `Evento "${eventDetails.title}" criado`,
      details: {
        eventTitle: eventDetails.title,
        eventDate: eventDetails.date,
        eventLocation: eventDetails.location
      }
    });
  }

  // Registra atualização de evento
  recordEventUpdated(eventId, userId, userName, changes) {
    const changesList = Object.keys(changes).map(key => 
      `${key}: ${changes[key].from} → ${changes[key].to}`
    ).join(', ');

    return this.addHistoryEntry(eventId, {
      type: HISTORY_ACTION_TYPES.EVENT_UPDATED,
      userId,
      userName,
      description: `Evento atualizado: ${changesList}`,
      details: { changes }
    });
  }

  // Registra mudança de status
  recordStatusChanged(eventId, userId, userName, oldStatus, newStatus) {
    return this.addHistoryEntry(eventId, {
      type: HISTORY_ACTION_TYPES.STATUS_CHANGED,
      userId,
      userName,
      description: `Status alterado de "${oldStatus}" para "${newStatus}"`,
      details: { oldStatus, newStatus }
    });
  }

  // Registra confirmação de participação
  recordParticipationConfirmed(eventId, userId, userName, companions = 0) {
    const companionsText = companions > 0 ? ` com ${companions} convidado(s)` : '';
    
    return this.addHistoryEntry(eventId, {
      type: HISTORY_ACTION_TYPES.PARTICIPATION_CONFIRMED,
      userId,
      userName,
      description: `Participação confirmada${companionsText}`,
      details: { companions }
    });
  }

  // Registra cancelamento de participação
  recordParticipationCancelled(eventId, userId, userName, reason) {
    return this.addHistoryEntry(eventId, {
      type: HISTORY_ACTION_TYPES.PARTICIPATION_CANCELLED,
      userId,
      userName,
      description: `Participação cancelada${reason ? `: ${reason}` : ''}`,
      details: { reason }
    });
  }

  // Registra confirmação de chegada com geolocalização
  recordArrivalConfirmed(eventId, userId, userName, companions, location, locationVerified = false) {
    const companionsText = companions > 0 ? ` com ${companions} convidado(s)` : '';
    const locationText = locationVerified ? ' (localização verificada)' : ' (localização não verificada)';
    
    return this.addHistoryEntry(eventId, {
      type: HISTORY_ACTION_TYPES.ARRIVAL_CONFIRMED,
      userId,
      userName,
      description: `Chegada confirmada${companionsText}${locationText}`,
      details: { companions, actualCompanions: companions },
      location,
      locationVerification: locationVerified ? 
        LOCATION_VERIFICATION_STATUS.VERIFIED : 
        LOCATION_VERIFICATION_STATUS.FAILED
    });
  }

  // Registra verificação de localização
  recordLocationVerification(eventId, userId, userName, location, verified, distance) {
    const status = verified ? 'verificada' : 'falhou';
    const distanceText = distance ? ` (distância: ${distance}m)` : '';
    
    return this.addHistoryEntry(eventId, {
      type: HISTORY_ACTION_TYPES.LOCATION_VERIFIED,
      userId,
      userName,
      description: `Verificação de localização ${status}${distanceText}`,
      details: { verified, distance },
      location,
      locationVerification: verified ? 
        LOCATION_VERIFICATION_STATUS.VERIFIED : 
        LOCATION_VERIFICATION_STATUS.FAILED
    });
  }

  // Obtém histórico de um evento
  getEventHistory(eventId) {
    const history = this.histories.get(eventId) || [];
    return history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  // Obtém histórico filtrado por tipo de ação
  getEventHistoryByType(eventId, actionType) {
    const history = this.getEventHistory(eventId);
    return history.filter(entry => entry.actionType === actionType);
  }

  // Obtém estatísticas do histórico
  getEventHistoryStats(eventId) {
    const history = this.getEventHistory(eventId);
    
    const stats = {
      totalActions: history.length,
      participationConfirmations: 0,
      participationCancellations: 0,
      arrivalConfirmations: 0,
      locationVerifications: 0,
      statusChanges: 0,
      totalCompanions: 0,
      verifiedArrivals: 0
    };

    history.forEach(entry => {
      switch (entry.actionType) {
        case HISTORY_ACTION_TYPES.PARTICIPATION_CONFIRMED:
          stats.participationConfirmations++;
          stats.totalCompanions += entry.details.companions || 0;
          break;
        case HISTORY_ACTION_TYPES.PARTICIPATION_CANCELLED:
          stats.participationCancellations++;
          break;
        case HISTORY_ACTION_TYPES.ARRIVAL_CONFIRMED:
          stats.arrivalConfirmations++;
          if (entry.locationVerification === LOCATION_VERIFICATION_STATUS.VERIFIED) {
            stats.verifiedArrivals++;
          }
          break;
        case HISTORY_ACTION_TYPES.LOCATION_VERIFIED:
          stats.locationVerifications++;
          break;
        case HISTORY_ACTION_TYPES.STATUS_CHANGED:
          stats.statusChanges++;
          break;
      }
    });

    return stats;
  }

  // Obtém todos os históricos
  getAllHistories() {
    const allHistories = {};
    for (const [eventId, history] of this.histories) {
      allHistories[eventId] = history;
    }
    return allHistories;
  }

  // Remove histórico de um evento
  removeEventHistory(eventId) {
    this.histories.delete(eventId);
    this.saveHistoriesToStorage();
  }

  // Limpa todos os históricos
  clearAllHistories() {
    this.histories.clear();
    this.saveHistoriesToStorage();
  }

  // Gera ID único para entrada do histórico
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Exporta histórico para CSV
  exportHistoryToCSV(eventId) {
    const history = this.getEventHistory(eventId);
    
    const headers = [
      'Data/Hora',
      'Usuário', 
      'Ação',
      'Descrição',
      'Localização Verificada',
      'Detalhes'
    ];

    const rows = history.map(entry => [
      new Date(entry.timestamp).toLocaleString('pt-BR'),
      entry.userName,
      entry.actionType,
      entry.description,
      entry.locationVerification === LOCATION_VERIFICATION_STATUS.VERIFIED ? 'Sim' : 'Não',
      JSON.stringify(entry.details)
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return csvContent;
  }
}

// Instância singleton do serviço
const eventHistoryService = new EventHistoryService();

export default eventHistoryService;