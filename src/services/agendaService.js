// Serviço para gerenciamento da agenda de campanha
import { supporterService } from './supporterService';
import eventHistoryService, { HISTORY_ACTION_TYPES } from './eventHistoryService';
import geolocationService from './geolocationService';

// Função utilitária para simular delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Sistema de eventos para sincronização entre módulos
class AgendaEventEmitter extends EventTarget {
  emit(eventType, data) {
    this.dispatchEvent(new CustomEvent(eventType, { detail: data }));
  }

  on(eventType, callback) {
    this.addEventListener(eventType, callback);
  }

  off(eventType, callback) {
    this.removeEventListener(eventType, callback);
  }
}

// Instância global do emissor de eventos
const agendaEventEmitter = new AgendaEventEmitter();

// Contador global para numeração sequencial de eventos
let eventSequentialCounter = 10; // Começando com 10 pois já temos 10 eventos mockados

// Tipos de eventos emitidos
export const AGENDA_EVENTS = {
  EVENT_CREATED: 'event_created',
  EVENT_UPDATED: 'event_updated',
  EVENT_DELETED: 'event_deleted',
  EVENT_STATUS_CHANGED: 'event_status_changed',
  PARTICIPATION_CHANGED: 'participation_changed'
};

// Tipos de eventos
export const EVENT_TYPES = {
  VISITA_LOCAL: 'visita_local',
  VISITA_EQUIPE: 'visita_equipe',
  REUNIAO: 'reuniao',
  EVENTO: 'evento',
  CAPACITACAO: 'capacitacao',
  PANFLETAGEM: 'panfletagem',
  OUTROS: 'outros'
};

// Status dos eventos
export const EVENT_STATUS = {
  AGENDADA: 'agendada',
  CONFIRMADA: 'confirmada',
  REALIZADA: 'realizada',
  CANCELADA: 'cancelada'
};

// Função para gerar datas dinâmicas
const generateDynamicDates = () => {
  const today = new Date();
  const dates = [];
  
  // Gerar próximos 7 dias
  for (let i = 1; i <= 7; i++) {
    const date = new Date(today.getTime() + i * 24 * 60 * 60 * 1000);
    dates.push(date.toISOString().split('T')[0]);
  }
  
  return dates;
};

// Dados mockados da agenda
const mockAgendaEvents = [
  {
    id: 1,
    sequentialNumber: 1,
    title: 'Reunião com Líderes - Zona Norte',
    description: 'Reunião mensal com líderes da zona norte para alinhamento de estratégias',
    date: generateDynamicDates()[0],
    time: '19:00',
    endTime: '21:00',
    type: EVENT_TYPES.REUNIAO,
    status: EVENT_STATUS.AGENDADA,
    location: {
      address: 'Centro Comunitário - Vila Nova',
      neighborhood: 'Vila Nova',
      region: 'Norte'
    },
    responsible: {
      id: 1,
      name: 'Maria Santos',
      phone: '(11) 99999-1111',
      role: 'Coordenador'
    },
    participants: [
      { userId: 2, name: 'João Silva', confirmed: true, companions: 2, totalPeople: 3 },
      { userId: 3, name: 'Ana Costa', confirmed: false, companions: 0, totalPeople: 0 },
      { userId: 4, name: 'Pedro Oliveira', confirmed: true, companions: 1, totalPeople: 2 }
    ],
    maxParticipants: 30,
    notes: 'Trazer relatórios de visitas da semana anterior',
    createdAt: '2025-01-15T10:00:00Z',
    updatedAt: '2025-01-15T10:00:00Z'
  },
  {
    id: 2,
    sequentialNumber: 2,
    title: 'Visita aos Apoiadores - Centro',
    description: 'Visita de acompanhamento aos apoiadores da região central',
    date: generateDynamicDates()[1],
    time: '14:00',
    endTime: '17:00',
    type: EVENT_TYPES.VISITA_LOCAL,
    status: EVENT_STATUS.CONFIRMADA,
    location: {
      address: 'Rua das Flores, 123',
      neighborhood: 'Centro',
      region: 'Centro'
    },
    responsible: {
      id: 2,
      name: 'João Silva',
      phone: '(11) 99999-2222',
      role: 'Líder'
    },
    participants: [
      { userId: 5, name: 'Carlos Lima', confirmed: true, companions: 0, totalPeople: 1 },
      { userId: 6, name: 'Lucia Mendes', confirmed: true, companions: 3, totalPeople: 4 }
    ],
    supportersToVisit: [
      { id: 1, name: 'José Ferreira', address: 'Rua A, 100' },
      { id: 2, name: 'Maria Oliveira', address: 'Rua B, 200' }
    ],
    maxParticipants: 20,
    notes: 'Levar material de campanha atualizado',
    createdAt: '2025-01-16T09:00:00Z',
    updatedAt: '2025-01-20T15:30:00Z'
  },
  {
    id: 3,
    sequentialNumber: 3,
    title: 'Evento de Mobilização',
    description: 'Grande evento de mobilização na praça central',
    date: generateDynamicDates()[2],
    time: '18:30',
    endTime: '21:30',
    type: EVENT_TYPES.EVENTO,
    status: EVENT_STATUS.CONFIRMADA,
    location: {
      address: 'Praça Central',
      neighborhood: 'Centro',
      region: 'Centro'
    },
    responsible: {
      id: 3,
      name: 'Ana Costa',
      phone: '(11) 99999-3333',
      role: 'Coordenador'
    },
    participants: [
      { userId: 1, name: 'Maria Santos', confirmed: true, companions: 0, totalPeople: 1 },
      { userId: 2, name: 'João Silva', confirmed: true, companions: 1, totalPeople: 2 },
      { userId: 4, name: 'Pedro Oliveira', confirmed: true, companions: 2, totalPeople: 3 },
      { userId: 7, name: 'Roberto Silva', confirmed: false, companions: 0, totalPeople: 0 }
    ],
    expectedAttendees: 200,
    notes: 'Evento principal da semana - confirmar som e estrutura',
    createdAt: '2025-01-10T14:00:00Z',
    updatedAt: '2025-01-21T11:00:00Z'
  },
  {
    id: 4,
    sequentialNumber: 4,
    title: 'Capacitação de Equipe',
    description: 'Treinamento sobre abordagem e cadastro de apoiadores',
    date: generateDynamicDates()[3],
    time: '16:00',
    endTime: '18:00',
    type: EVENT_TYPES.CAPACITACAO,
    status: EVENT_STATUS.AGENDADA,
    location: {
      address: 'Sede da Campanha',
      neighborhood: 'Centro',
      region: 'Centro'
    },
    responsible: {
      id: 4,
      name: 'Carlos Oliveira',
      phone: '(11) 99999-4444',
      role: 'Coordenador'
    },
    participants: [
      { userId: 8, name: 'Fernanda Costa', confirmed: false, companions: 0, totalPeople: 0 },
      { userId: 9, name: 'Ricardo Santos', confirmed: false, companions: 0, totalPeople: 0 },
      { userId: 10, name: 'Juliana Lima', confirmed: false, companions: 0, totalPeople: 0 }
    ],
    notes: 'Preparar material didático e certificados',
    createdAt: '2025-01-18T16:00:00Z',
    updatedAt: '2025-01-18T16:00:00Z'
  },
  {
    id: 5,
    sequentialNumber: 5,
    title: 'Panfletagem - Terminal Rodoviário',
    description: 'Distribuição de material de campanha no terminal',
    date: generateDynamicDates()[4],
    time: '08:00',
    endTime: '12:00',
    type: EVENT_TYPES.PANFLETAGEM,
    status: EVENT_STATUS.AGENDADA,
    location: {
      address: 'Terminal Rodoviário',
      neighborhood: 'Centro',
      region: 'Centro'
    },
    responsible: {
      id: 5,
      name: 'Lucia Mendes',
      phone: '(11) 99999-5555',
      role: 'Líder'
    },
    participants: [
      { userId: 11, name: 'Paulo Ferreira', confirmed: true, companions: 1, totalPeople: 2 },
      { userId: 12, name: 'Sandra Oliveira', confirmed: true, companions: 0, totalPeople: 1 },
      { userId: 13, name: 'Marcos Silva', confirmed: false, companions: 0, totalPeople: 0 }
    ],
    materialNeeded: ['Panfletos', 'Adesivos', 'Camisetas'],
    notes: 'Chegar cedo para pegar os melhores pontos',
    createdAt: '2025-01-19T10:00:00Z',
    updatedAt: '2025-01-19T10:00:00Z'
  },
  // Eventos históricos realizados
  {
    id: 6,
    sequentialNumber: 6,
    title: 'Reunião com Líderes - Zona Sul (Realizada)',
    description: 'Reunião mensal com líderes da zona sul - dezembro',
    date: '2024-12-20',
    time: '19:00',
    endTime: '21:00',
    type: EVENT_TYPES.REUNIAO,
    status: EVENT_STATUS.REALIZADA,
    location: {
      address: 'Centro Comunitário - Vila Madalena',
      neighborhood: 'Vila Madalena',
      region: 'Sul'
    },
    responsible: {
      id: 1,
      name: 'Maria Santos',
      phone: '(11) 99999-1111',
      role: 'Coordenador'
    },
    participants: [
      { userId: 2, name: 'João Silva', confirmed: true, attended: true, companions: 1, totalPeople: 2 },
      { userId: 3, name: 'Ana Costa', confirmed: true, attended: true, companions: 0, totalPeople: 1 },
      { userId: 4, name: 'Pedro Oliveira', confirmed: true, attended: false, companions: 0, totalPeople: 0 }
    ],
    maxParticipants: 25,
    actualAttendees: 18,
    notes: 'Reunião muito produtiva. Definidas estratégias para janeiro.',
    createdAt: '2024-12-10T10:00:00Z',
    updatedAt: '2024-12-20T22:00:00Z',
    completedAt: '2024-12-20T21:00:00Z'
  },
  {
    id: 7,
    sequentialNumber: 7,
    title: 'Evento de Natal - Comunidade (Realizado)',
    description: 'Evento de confraternização de fim de ano',
    date: '2024-12-15',
    time: '16:00',
    endTime: '20:00',
    type: EVENT_TYPES.EVENTO,
    status: EVENT_STATUS.REALIZADA,
    location: {
      address: 'Praça da Igreja - Vila Nova',
      neighborhood: 'Vila Nova',
      region: 'Norte'
    },
    responsible: {
      id: 2,
      name: 'João Silva',
      phone: '(11) 99999-2222',
      role: 'Líder'
    },
    participants: [
      { userId: 5, name: 'Carlos Lima', confirmed: true, attended: true, companions: 2, totalPeople: 3 },
      { userId: 6, name: 'Lucia Mendes', confirmed: true, attended: true, companions: 1, totalPeople: 2 },
      { userId: 8, name: 'Fernanda Costa', confirmed: true, attended: true, companions: 0, totalPeople: 1 }
    ],
    maxParticipants: 100,
    actualAttendees: 85,
    notes: 'Evento muito bem sucedido. Boa participação da comunidade.',
    createdAt: '2024-11-20T14:00:00Z',
    updatedAt: '2024-12-15T21:00:00Z',
    completedAt: '2024-12-15T20:00:00Z'
  },
  // Eventos cancelados
  {
    id: 8,
    sequentialNumber: 8,
    title: 'Visita aos Apoiadores - Zona Leste (Cancelada)',
    description: 'Visita cancelada devido ao mau tempo',
    date: '2024-12-22',
    time: '14:00',
    endTime: '17:00',
    type: EVENT_TYPES.VISITA_LOCAL,
    status: EVENT_STATUS.CANCELADA,
    location: {
      address: 'Rua das Palmeiras, 456',
      neighborhood: 'Vila Esperança',
      region: 'Leste'
    },
    responsible: {
      id: 3,
      name: 'Ana Costa',
      phone: '(11) 99999-3333',
      role: 'Coordenador'
    },
    participants: [
      { userId: 9, name: 'Ricardo Santos', confirmed: true, attended: false, companions: 0, totalPeople: 1 },
      { userId: 10, name: 'Juliana Lima', confirmed: true, attended: false, companions: 2, totalPeople: 3 }
    ],
    maxParticipants: 15,
    cancelReason: 'Condições climáticas adversas - chuva forte',
    notes: 'Reagendado para janeiro de 2025',
    createdAt: '2024-12-15T09:00:00Z',
    updatedAt: '2024-12-22T08:00:00Z',
    cancelledAt: '2024-12-22T08:00:00Z'
  },
  {
    id: 9,
    sequentialNumber: 9,
    title: 'Capacitação Online - Cancelada',
    description: 'Treinamento online cancelado por problemas técnicos',
    date: '2024-12-18',
    time: '20:00',
    endTime: '22:00',
    type: EVENT_TYPES.CAPACITACAO,
    status: EVENT_STATUS.CANCELADA,
    location: {
      address: 'Online - Plataforma Zoom',
      neighborhood: 'Virtual',
      region: 'Online'
    },
    responsible: {
      id: 4,
      name: 'Carlos Oliveira',
      phone: '(11) 99999-4444',
      role: 'Coordenador'
    },
    participants: [
      { userId: 11, name: 'Paulo Ferreira', confirmed: true, attended: false },
      { userId: 12, name: 'Sandra Oliveira', confirmed: true, attended: false },
      { userId: 13, name: 'Marcos Silva', confirmed: false, attended: false }
    ],
    maxParticipants: 50,
    cancelReason: 'Falha na plataforma de videoconferência',
    notes: 'Será reagendado com nova plataforma',
    createdAt: '2024-12-10T16:00:00Z',
    updatedAt: '2024-12-18T19:30:00Z',
    cancelledAt: '2024-12-18T19:30:00Z'
  },
  {
    id: 10,
    sequentialNumber: 10,
    title: 'Reunião Extraordinária - Novembro (Realizada)',
    description: 'Reunião de emergência para tratar questões urgentes',
    date: '2024-11-28',
    time: '18:00',
    endTime: '20:00',
    type: EVENT_TYPES.REUNIAO,
    status: EVENT_STATUS.REALIZADA,
    location: {
      address: 'Sede da Campanha',
      neighborhood: 'Centro',
      region: 'Centro'
    },
    responsible: {
      id: 1,
      name: 'Maria Santos',
      phone: '(11) 99999-1111',
      role: 'Coordenador'
    },
    participants: [
      { id: 2, name: 'João Silva', confirmed: true, attended: true, companions: 0, totalPeople: 1 },
      { id: 3, name: 'Ana Costa', confirmed: true, attended: true, companions: 0, totalPeople: 1 },
      { id: 4, name: 'Pedro Oliveira', confirmed: true, attended: true, companions: 0, totalPeople: 1 },
      { id: 5, name: 'Carlos Lima', confirmed: true, attended: false, companions: 0, totalPeople: 0 }
    ],
    maxParticipants: 20,
    actualAttendees: 12,
    notes: 'Questões resolvidas com sucesso. Próximos passos definidos.',
    createdAt: '2024-11-25T10:00:00Z',
    updatedAt: '2024-11-28T20:30:00Z',
    completedAt: '2024-11-28T20:00:00Z'
  }
];

// Histórico de visitas
const mockVisitHistory = [
  {
    id: 1,
    eventId: 2,
    supporterId: 1,
    supporterName: 'José Ferreira',
    date: '2025-01-15',
    time: '15:30',
    status: EVENT_STATUS.REALIZADA,
    notes: 'Apoiador confirmou participação no evento. Solicitou mais informações sobre propostas.',
    visitedBy: 'João Silva',
    nextVisitScheduled: '2025-01-30'
  },
  {
    id: 2,
    eventId: 2,
    supporterId: 2,
    supporterName: 'Maria Oliveira',
    date: '2025-01-15',
    time: '16:15',
    status: EVENT_STATUS.REALIZADA,
    notes: 'Apoiadora muito engajada. Ofereceu ajuda para mobilização.',
    visitedBy: 'João Silva',
    nextVisitScheduled: null
  }
];

export const agendaService = {
  // Buscar todos os eventos
  async getEvents(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    let events = [...mockAgendaEvents];
    
    // Aplicar filtros
    if (filters.startDate) {
      events = events.filter(event => event.date >= filters.startDate);
    }
    
    if (filters.endDate) {
      events = events.filter(event => event.date <= filters.endDate);
    }
    
    if (filters.type) {
      events = events.filter(event => event.type === filters.type);
    }
    
    if (filters.status) {
      events = events.filter(event => event.status === filters.status);
    }
    
    if (filters.responsible) {
      events = events.filter(event => 
        event.responsible.name.toLowerCase().includes(filters.responsible.toLowerCase())
      );
    }
    
    if (filters.region) {
      events = events.filter(event => event.location.region === filters.region);
    }
    
    // Ordenar por data
    events.sort((a, b) => new Date(a.date + ' ' + a.time) - new Date(b.date + ' ' + b.time));
    
    return events;
  },

  // Buscar evento por ID
  async getEventById(id) {
    await new Promise(resolve => setTimeout(resolve, 200));
    return mockAgendaEvents.find(event => event.id === parseInt(id));
  },

  // Criar novo evento
  async createEvent(eventData) {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    // Incrementar contador sequencial
    eventSequentialCounter++;
    
    const newEvent = {
      id: Math.max(...mockAgendaEvents.map(e => e.id)) + 1,
      sequentialNumber: eventSequentialCounter,
      ...eventData,
      status: EVENT_STATUS.AGENDADA,
      participants: eventData.participants || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    mockAgendaEvents.push(newEvent);
    
    // Registrar no histórico
    eventHistoryService.recordEventCreated(
      newEvent.id,
      eventData.createdBy || 'system',
      eventData.createdByName || 'Sistema',
      newEvent
    );
    
    // Emitir evento de criação
    agendaEventEmitter.emit(AGENDA_EVENTS.EVENT_CREATED, {
      event: newEvent,
      timestamp: new Date().toISOString()
    });
    
    return newEvent;
  },

  // Atualizar evento
  async updateEvent(id, eventData) {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    const index = mockAgendaEvents.findIndex(event => event.id === parseInt(id));
    if (index === -1) {
      throw new Error('Evento não encontrado');
    }
    
    const oldEvent = { ...mockAgendaEvents[index] };
    
    mockAgendaEvents[index] = {
      ...mockAgendaEvents[index],
      ...eventData,
      updatedAt: new Date().toISOString()
    };
    
    // Registrar mudanças no histórico
    const changes = {};
    Object.keys(eventData).forEach(key => {
      if (oldEvent[key] !== eventData[key]) {
        changes[key] = {
          from: oldEvent[key],
          to: eventData[key]
        };
      }
    });
    
    if (Object.keys(changes).length > 0) {
      eventHistoryService.recordEventUpdated(
        parseInt(id),
        eventData.updatedBy || 'system',
        eventData.updatedByName || 'Sistema',
        changes
      );
    }
    
    // Emitir evento de atualização
    agendaEventEmitter.emit(AGENDA_EVENTS.EVENT_UPDATED, {
      event: mockAgendaEvents[index],
      oldEvent,
      timestamp: new Date().toISOString()
    });
    
    return mockAgendaEvents[index];
  },

  // Deletar evento
  async deleteEvent(id) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const index = mockAgendaEvents.findIndex(event => event.id === parseInt(id));
    if (index === -1) {
      throw new Error('Evento não encontrado');
    }
    
    const deletedEvent = { ...mockAgendaEvents[index] };
    mockAgendaEvents.splice(index, 1);
    
    // Emitir evento de exclusão
    agendaEventEmitter.emit(AGENDA_EVENTS.EVENT_DELETED, {
      event: deletedEvent,
      timestamp: new Date().toISOString()
    });
    
    return true;
  },

  // Confirmar presença
  async confirmParticipation(eventId, participantId, confirmed = true, companions = 0, cancelationType = 'normal') {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const event = mockAgendaEvents.find(e => e.id === parseInt(eventId));
    if (!event) {
      throw new Error('Evento não encontrado');
    }
    
    let participant = event.participants.find(p => p.userId === parseInt(participantId));
    
    // Se o participante não existe, adiciona ele à lista
    if (!participant) {
      participant = {
        userId: parseInt(participantId),
        name: `Usuário ${participantId}`, // Em uma aplicação real, buscar o nome do usuário
        confirmed: false,
        companions: 0,
        totalPeople: 0
      };
      event.participants.push(participant);
    }
    
    if (confirmed) {
      // Confirmando: define o número de acompanhantes
      participant.confirmed = true;
      participant.companions = companions;
      participant.totalPeople = companions + 1;
    } else {
      // Cancelando: verifica o tipo de cancelamento
      switch(cancelationType) {
        case 'user_only':
          // Cancela apenas o usuário, mantém os apoiadores
          participant.confirmed = false;
          participant.totalPeople = participant.companions; // Só os apoiadores
          break;
          
        case 'supporters_only':
          // Cancela apenas os apoiadores especificados, usuário continua
          participant.confirmed = true;
          const remainingCompanions = Math.max(0, participant.companions - companions);
          participant.companions = remainingCompanions;
          participant.totalPeople = remainingCompanions + 1; // Apoiadores restantes + usuário
          break;
          
        case 'all':
        case 'custom':
        default:
          // Cancelamento tradicional: usuário + apoiadores especificados
          participant.confirmed = false;
          const remainingAfterCancel = Math.max(0, participant.companions - companions);
          participant.companions = remainingAfterCancel;
          participant.totalPeople = remainingAfterCancel; // Só os apoiadores que restaram
          break;
      }
    }
    
    event.updatedAt = new Date().toISOString();
    
    // Registrar mudança de participação no histórico
    if (confirmed) {
      eventHistoryService.recordParticipationConfirmed(
        parseInt(eventId),
        parseInt(participantId),
        participant.name,
        companions
      );
    } else {
      eventHistoryService.recordParticipationCancelled(
        parseInt(eventId),
        parseInt(participantId),
        participant.name,
        cancelationType
      );
    }
    
    // Emitir evento de mudança de participação
    agendaEventEmitter.emit(AGENDA_EVENTS.PARTICIPATION_CHANGED, {
      event,
      participant,
      confirmed,
      companions,
      cancelationType,
      timestamp: new Date().toISOString()
    });
    
    return event;
  },

  // Buscar histórico de visitas
  async getVisitHistory(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    let history = [...mockVisitHistory];
    
    if (filters.supporterId) {
      history = history.filter(visit => visit.supporterId === parseInt(filters.supporterId));
    }
    
    if (filters.startDate) {
      history = history.filter(visit => visit.date >= filters.startDate);
    }
    
    if (filters.endDate) {
      history = history.filter(visit => visit.date <= filters.endDate);
    }
    
    return history.sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  // Registrar visita
  async recordVisit(visitData) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const newVisit = {
      id: Math.max(...mockVisitHistory.map(v => v.id)) + 1,
      ...visitData,
      date: visitData.date || new Date().toISOString().split('T')[0],
      time: visitData.time || new Date().toTimeString().slice(0, 5)
    };
    
    mockVisitHistory.push(newVisit);
    return newVisit;
  },

  // Buscar eventos da semana atual
  async getWeeklyEvents() {
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    const endOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 6));
    
    return this.getEvents({
      startDate: startOfWeek.toISOString().split('T')[0],
      endDate: endOfWeek.toISOString().split('T')[0]
    });
  },

  // Buscar próximos eventos (próximos 7 dias)
  async getUpcomingEvents() {
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    return this.getEvents({
      startDate: today.toISOString().split('T')[0],
      endDate: nextWeek.toISOString().split('T')[0],
      status: EVENT_STATUS.AGENDADA
    });
  },

  // Buscar estatísticas da agenda
  async getAgendaStatistics() {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = today.slice(0, 7);
    
    const thisMonthEvents = mockAgendaEvents.filter(event => 
      event.date.startsWith(thisMonth)
    );
    
    const upcomingEvents = mockAgendaEvents.filter(event => 
      event.date >= today && event.status !== EVENT_STATUS.CANCELADA
    );
    
    const completedEvents = mockAgendaEvents.filter(event => 
      event.status === EVENT_STATUS.REALIZADA
    );
    
    return {
      totalEvents: mockAgendaEvents.length,
      thisMonthEvents: thisMonthEvents.length,
      upcomingEvents: upcomingEvents.length,
      completedEvents: completedEvents.length,
      canceledEvents: mockAgendaEvents.filter(e => e.status === EVENT_STATUS.CANCELADA).length,
      eventsByType: Object.values(EVENT_TYPES).map(type => ({
        type,
        count: mockAgendaEvents.filter(e => e.type === type).length
      })),
      eventsByStatus: Object.values(EVENT_STATUS).map(status => ({
        status,
        count: mockAgendaEvents.filter(e => e.status === status).length
      }))
    };
  },

  // Buscar regiões disponíveis
  getAvailableRegions() {
    const regions = [...new Set(mockAgendaEvents.map(event => event.location.region))];
    return regions.sort();
  },

  // Buscar responsáveis disponíveis
  getAvailableResponsibles() {
    const responsibles = mockAgendaEvents.map(event => event.responsible);
    const uniqueResponsibles = responsibles.filter((responsible, index, self) => 
      index === self.findIndex(r => r.id === responsible.id)
    );
    return uniqueResponsibles.sort((a, b) => a.name.localeCompare(b.name));
  },

  // Formatar tipo de evento para exibição
  formatEventType(type) {
    const types = {
      [EVENT_TYPES.VISITA_LOCAL]: 'Visita Local',
      [EVENT_TYPES.VISITA_EQUIPE]: 'Visita Equipe',
      [EVENT_TYPES.REUNIAO]: 'Reunião',
      [EVENT_TYPES.EVENTO]: 'Evento',
      [EVENT_TYPES.CAPACITACAO]: 'Capacitação',
      [EVENT_TYPES.PANFLETAGEM]: 'Panfletagem',
      [EVENT_TYPES.OUTROS]: 'Outros'
    };
    return types[type] || type;
  },

  // Formatar status do evento para exibição
  formatEventStatus(status) {
    const statuses = {
      [EVENT_STATUS.AGENDADA]: 'Agendada',
      [EVENT_STATUS.CONFIRMADA]: 'Confirmada',
      [EVENT_STATUS.REALIZADA]: 'Realizada',
      [EVENT_STATUS.CANCELADA]: 'Cancelada'
    };
    return statuses[status] || status;
  },

  // Gerar link único para confirmação de presença
  generateConfirmationLink(eventId, participantId = null) {
    const baseUrl = window.location.origin;
    const token = this.generateSecureToken(eventId, participantId);
    
    if (participantId) {
      return `${baseUrl}/confirmar-evento/${eventId}?participant=${participantId}&token=${token}`;
    } else {
      return `${baseUrl}/confirmar-evento/${eventId}?token=${token}`;
    }
  },

  // Gerar token seguro para validação
  generateSecureToken(eventId, participantId = null) {
    const data = `${eventId}-${participantId || 'public'}-${Date.now()}`;
    return btoa(data).replace(/[+/=]/g, '').substring(0, 16);
  },

  // Gerar mensagem para WhatsApp
  generateWhatsAppMessage(event, participantName = null, confirmationLink) {
    const eventDate = new Date(event.date).toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const greeting = participantName ? `Olá ${participantName}!` : 'Olá!';
    
    return `${greeting}

📅 *${event.title}*

🗓️ *Data:* ${eventDate}
⏰ *Horário:* ${event.time}${event.endTime ? ` às ${event.endTime}` : ''}
📍 *Local:* ${event.location.address}

${event.description}

Para confirmar sua presença, clique no link abaixo:
${confirmationLink}

Qualquer dúvida, entre em contato conosco!

_Campanha 2024_`;
  },

  // Gerar mensagem para SMS
  generateSMSMessage(event, confirmationLink) {
    const eventDate = new Date(event.date).toLocaleDateString('pt-BR');
    
    return `Evento: ${event.title}
Data: ${eventDate} às ${event.time}
Local: ${event.location.address}

Confirme sua presença: ${confirmationLink}`;
  },

  // Enviar convites para participantes
  async sendInvitations(eventId, participants = [], method = 'whatsapp', customMessage = null) {
    try {
      const event = await this.getEventById(eventId);
      if (!event) {
        throw new Error('Evento não encontrado');
      }

      const invitations = [];

      for (const participant of participants) {
        const confirmationLink = this.generateConfirmationLink(eventId, participant.id || participant.name);
        
        if (method === 'whatsapp') {
          let message;
          if (customMessage) {
            // Substituir placeholder na mensagem personalizada
            message = customMessage.replace('{confirmationLink}', confirmationLink);
          } else {
            message = this.generateWhatsAppMessage(event, participant.name, confirmationLink);
          }
          
          const whatsappUrl = `https://wa.me/55${participant.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
          
          invitations.push({
            participantId: participant.id || participant.name,
            participantName: participant.name,
            method: 'whatsapp',
            url: whatsappUrl,
            message: message,
            confirmationLink: confirmationLink
          });
        } else if (method === 'sms') {
          let message;
          if (customMessage) {
            message = customMessage.replace('{confirmationLink}', confirmationLink);
          } else {
            message = this.generateSMSMessage(event, confirmationLink);
          }
          
          invitations.push({
            participantId: participant.id || participant.name,
            participantName: participant.name,
            method: 'sms',
            phone: participant.phone,
            message: message,
            confirmationLink: confirmationLink
          });
        }
      }

      return invitations;
    } catch (error) {
      console.error('Erro ao gerar convites:', error);
      throw error;
    }
  },

  // Gerar link público para o evento
  generatePublicEventLink(eventId) {
    const baseUrl = window.location.origin;
    const token = this.generateSecureToken(eventId);
    return `${baseUrl}/confirmar-evento/${eventId}?token=${token}`;
  },

  // Calcular totais de pessoas para um evento
  calculateEventTotals(eventId) {
    const event = mockAgendaEvents.find(e => e.id === parseInt(eventId));
    if (!event) {
      throw new Error('Evento não encontrado');
    }

    const confirmedParticipants = event.participants.filter(p => p.confirmed);
    const totalConfirmed = confirmedParticipants.reduce((sum, p) => sum + (p.totalPeople || 1), 0);
    const totalExpected = event.maxParticipants || 50; // Valor padrão se não especificado

    return {
      totalExpected,
      totalConfirmed,
      confirmedParticipants: confirmedParticipants.length,
      totalParticipants: event.participants.length,
      availableSpots: Math.max(0, totalExpected - totalConfirmed)
    };
  },

  // Funções de histórico de eventos
  
  // Buscar eventos por status
  async getEventsByStatus(status) {
    await new Promise(resolve => setTimeout(resolve, 200));
    return mockAgendaEvents.filter(event => event.status === status);
  },

  // Buscar eventos realizados
  async getCompletedEvents(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    let events = mockAgendaEvents.filter(event => event.status === EVENT_STATUS.REALIZADA);
    
    // Aplicar filtros de data se fornecidos
    if (filters.startDate) {
      events = events.filter(event => new Date(event.date) >= new Date(filters.startDate));
    }
    
    if (filters.endDate) {
      events = events.filter(event => new Date(event.date) <= new Date(filters.endDate));
    }
    
    // Filtrar por tipo se fornecido
    if (filters.type) {
      events = events.filter(event => event.type === filters.type);
    }
    
    // Filtrar por região se fornecido
    if (filters.region) {
      events = events.filter(event => event.location.region === filters.region);
    }
    
    // Ordenar por data (mais recentes primeiro)
    events.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    return events;
  },

  // Buscar eventos cancelados
  async getCancelledEvents(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    let events = mockAgendaEvents.filter(event => event.status === EVENT_STATUS.CANCELADA);
    
    // Aplicar filtros de data se fornecidos
    if (filters.startDate) {
      events = events.filter(event => new Date(event.date) >= new Date(filters.startDate));
    }
    
    if (filters.endDate) {
      events = events.filter(event => new Date(event.date) <= new Date(filters.endDate));
    }
    
    // Filtrar por tipo se fornecido
    if (filters.type) {
      events = events.filter(event => event.type === filters.type);
    }
    
    // Filtrar por região se fornecido
    if (filters.region) {
      events = events.filter(event => event.location.region === filters.region);
    }
    
    // Ordenar por data (mais recentes primeiro)
    events.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    return events;
  },

  // Buscar histórico completo de eventos
  async getEventHistory(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    let events = [...mockAgendaEvents];
    
    // Filtrar por status se fornecido
    if (filters.status) {
      events = events.filter(event => event.status === filters.status);
    }
    
    // Aplicar filtros de data se fornecidos
    if (filters.startDate) {
      events = events.filter(event => new Date(event.date) >= new Date(filters.startDate));
    }
    
    if (filters.endDate) {
      events = events.filter(event => new Date(event.date) <= new Date(filters.endDate));
    }
    
    // Filtrar por tipo se fornecido
    if (filters.type) {
      events = events.filter(event => event.type === filters.type);
    }
    
    // Filtrar por região se fornecido
    if (filters.region) {
      events = events.filter(event => event.location.region === filters.region);
    }
    
    // Filtrar por responsável se fornecido
    if (filters.responsibleId) {
      events = events.filter(event => event.responsible.id === parseInt(filters.responsibleId));
    }
    
    // Ordenar por data (mais recentes primeiro)
    events.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    return events;
  },

  // Obter estatísticas do histórico de eventos
  async getEventHistoryStats(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const events = await this.getEventHistory(filters);
    
    const stats = {
      total: events.length,
      completed: events.filter(e => e.status === EVENT_STATUS.REALIZADA).length,
      cancelled: events.filter(e => e.status === EVENT_STATUS.CANCELADA).length,
      scheduled: events.filter(e => e.status === EVENT_STATUS.AGENDADA).length,
      confirmed: events.filter(e => e.status === EVENT_STATUS.CONFIRMADA).length,
      byType: {},
      byRegion: {},
      byMonth: {},
      totalParticipants: 0,
      totalAttendees: 0
    };
    
    // Estatísticas por tipo
    Object.values(EVENT_TYPES).forEach(type => {
      stats.byType[type] = events.filter(e => e.type === type).length;
    });
    
    // Estatísticas por região
    events.forEach(event => {
      const region = event.location.region;
      stats.byRegion[region] = (stats.byRegion[region] || 0) + 1;
    });
    
    // Estatísticas por mês
    events.forEach(event => {
      const month = new Date(event.date).toISOString().substring(0, 7); // YYYY-MM
      stats.byMonth[month] = (stats.byMonth[month] || 0) + 1;
    });
    
    // Calcular totais de participantes
    events.forEach(event => {
      if (event.participants) {
        stats.totalParticipants += event.participants.length;
        
        if (event.status === EVENT_STATUS.REALIZADA && event.actualAttendees) {
          stats.totalAttendees += event.actualAttendees;
        }
      }
    });
    
    return stats;
  },

  // Marcar evento como realizado
  async markEventAsCompleted(eventId, completionData = {}) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const event = mockAgendaEvents.find(e => e.id === parseInt(eventId));
    if (!event) {
      throw new Error('Evento não encontrado');
    }
    
    if (event.status !== EVENT_STATUS.CONFIRMADA && event.status !== EVENT_STATUS.AGENDADA) {
      throw new Error('Apenas eventos agendados ou confirmados podem ser marcados como realizados');
    }
    
    const oldStatus = event.status;
    
    // Atualizar status e dados de conclusão
    event.status = EVENT_STATUS.REALIZADA;
    event.completedAt = new Date().toISOString();
    event.updatedAt = new Date().toISOString();
    
    // Adicionar dados de conclusão se fornecidos
    if (completionData.actualAttendees) {
      event.actualAttendees = completionData.actualAttendees;
    }
    
    if (completionData.notes) {
      event.notes = completionData.notes;
    }
    
    // Marcar participantes como presentes se fornecido
    if (completionData.attendanceList) {
      event.participants.forEach(participant => {
        const attendance = completionData.attendanceList.find(a => a.participantId === participant.id);
        if (attendance) {
          participant.attended = attendance.attended;
        }
      });
    }
    
    // Registrar mudança de status no histórico
    eventHistoryService.recordStatusChanged(
      parseInt(eventId),
      completionData.completedBy || 'system',
      completionData.completedByName || 'Sistema',
      oldStatus,
      EVENT_STATUS.REALIZADA
    );
    
    // Emitir evento de mudança de status
    agendaEventEmitter.emit(AGENDA_EVENTS.EVENT_STATUS_CHANGED, {
      event,
      oldStatus,
      newStatus: EVENT_STATUS.REALIZADA,
      timestamp: new Date().toISOString()
    });
    
    return event;
  },

  // Cancelar evento
  async cancelEvent(eventId, cancelReason) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const event = mockAgendaEvents.find(e => e.id === parseInt(eventId));
    if (!event) {
      throw new Error('Evento não encontrado');
    }
    
    if (event.status === EVENT_STATUS.REALIZADA) {
      throw new Error('Não é possível cancelar um evento já realizado');
    }
    
    if (event.status === EVENT_STATUS.CANCELADA) {
      throw new Error('Evento já está cancelado');
    }
    
    const oldStatus = event.status;
    
    // Atualizar status e dados de cancelamento
    event.status = EVENT_STATUS.CANCELADA;
    event.cancelledAt = new Date().toISOString();
    event.updatedAt = new Date().toISOString();
    event.cancelReason = cancelReason;
    
    // Marcar todos os participantes como não presentes
    event.participants.forEach(participant => {
      participant.attended = false;
    });
    
    // Registrar mudança de status no histórico
    eventHistoryService.recordStatusChanged(
      parseInt(eventId),
      cancelReason.cancelledBy || 'system',
      cancelReason.cancelledByName || 'Sistema',
      oldStatus,
      EVENT_STATUS.CANCELADA
    );
    
    // Emitir evento de mudança de status
    agendaEventEmitter.emit(AGENDA_EVENTS.EVENT_STATUS_CHANGED, {
      event,
      oldStatus,
      newStatus: EVENT_STATUS.CANCELADA,
      timestamp: new Date().toISOString()
    });
    
    return event;
  },

  // Exportar relatório do histórico
  async exportHistoryReport(filters = {}) {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const events = await this.getEventHistory(filters);
    
    // Cabeçalho do CSV
    const headers = [
      'ID',
      'Título',
      'Tipo',
      'Status',
      'Data',
      'Horário',
      'Endereço',
      'Bairro',
      'Região',
      'Responsável',
      'Telefone',
      'Participantes Esperados',
      'Participantes Reais',
      'Data de Criação',
      'Data de Atualização',
      'Observações'
    ];
    
    // Converter eventos para linhas CSV
    const rows = events.map(event => [
      event.id,
      `"${event.title}"`,
      event.type,
      event.status,
      event.date,
      event.time || '',
      `"${event.location.address}"`,
      `"${event.location.neighborhood}"`,
      `"${event.location.region}"`,
      `"${event.responsible.name}"`,
      event.responsible.phone || '',
      event.participants ? event.participants.length : 0,
      event.actualAttendees || '',
      event.createdAt ? new Date(event.createdAt).toLocaleDateString('pt-BR') : '',
      event.updatedAt ? new Date(event.updatedAt).toLocaleDateString('pt-BR') : '',
      `"${event.notes || ''}"`
    ]);
    
    // Combinar cabeçalho e linhas
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    
    return csvContent;
  },

  // Atualizar coordenadas do evento
  async updateEventCoordinates(eventId, coordinates) {
    await delay(300);
    
    const eventIndex = mockAgendaEvents.findIndex(e => e.id === eventId);
    if (eventIndex === -1) {
      throw new Error('Evento não encontrado');
    }
    
    mockAgendaEvents[eventIndex].location.coordinates = coordinates;
    mockAgendaEvents[eventIndex].updatedAt = new Date().toISOString();
    
    return mockAgendaEvents[eventIndex];
  },



  // Obter todos os apoiadores para envio de convites
  async getAllSupporters() {
    await delay(200);
    
    // Simulando busca de apoiadores do supporterService
    try {
      const { supporterService } = await import('./supporterService');
      const supporters = await supporterService.getSupporters();
      
      return supporters.map(supporter => ({
        id: supporter.id,
        name: supporter.name,
        phone: supporter.phone,
        whatsapp: supporter.whatsapp || supporter.phone
      }));
    } catch (error) {
      console.error('Erro ao buscar apoiadores:', error);
      return [];
    }
  },

  // Confirmar chegada com geolocalização
  async confirmArrival(eventId, participantId, companions, verifyLocation = true) {
    await delay(300);
    
    const event = mockAgendaEvents.find(e => e.id === parseInt(eventId));
    if (!event) {
      throw new Error('Evento não encontrado');
    }

    const participant = event.participants.find(p => p.id === parseInt(participantId));
    if (!participant) {
      throw new Error('Participante não encontrado');
    }

    if (!participant.confirmed) {
      throw new Error('Participante não confirmou presença no evento');
    }

    let locationResult = null;
    let locationVerified = false;

    // Verificar localização se solicitado e evento tem coordenadas
    if (verifyLocation && event.coordinates) {
      try {
        locationResult = await geolocationService.verifyLocationForEvent(
          event.coordinates,
          event.locationRadius || 100
        );
        locationVerified = locationResult.verified;

        // Registrar verificação de localização no histórico
        eventHistoryService.recordLocationVerification(
          parseInt(eventId),
          parseInt(participantId),
          participant.name,
          locationResult.userLocation,
          locationVerified,
          locationResult.distance
        );
      } catch (error) {
        console.warn('Erro na verificação de localização:', error);
        locationResult = {
          verified: false,
          message: 'Erro ao verificar localização',
          error: error.message
        };
      }
    }

    // Marcar chegada
    participant.arrived = true;
    participant.arrivalTime = new Date().toISOString();
    participant.actualCompanions = companions;
    participant.locationVerified = locationVerified;
    
    if (locationResult) {
      participant.arrivalLocation = locationResult.userLocation;
      participant.locationDistance = locationResult.distance;
    }

    event.updatedAt = new Date().toISOString();

    // Registrar chegada no histórico
    eventHistoryService.recordArrivalConfirmed(
      parseInt(eventId),
      parseInt(participantId),
      participant.name,
      companions,
      locationResult?.userLocation,
      locationVerified
    );

    return {
      success: true,
      participant,
      locationResult,
      message: locationVerified ? 
        'Chegada confirmada e localização verificada!' :
        'Chegada confirmada, mas localização não pôde ser verificada.'
    };
  },



  // Exportar histórico para CSV
  async exportEventHistoryCSV(eventId) {
    await delay(200);
    return eventHistoryService.exportHistoryToCSV(eventId);
  },

  // Verificar se usuário pode confirmar chegada
  async canConfirmArrival(eventId, participantId) {
    const event = mockAgendaEvents.find(e => e.id === parseInt(eventId));
    if (!event) return { canConfirm: false, reason: 'Evento não encontrado' };

    const participant = event.participants.find(p => p.id === parseInt(participantId));
    if (!participant) return { canConfirm: false, reason: 'Participante não encontrado' };

    if (!participant.confirmed) {
      return { canConfirm: false, reason: 'Participação não confirmada' };
    }

    if (participant.arrived) {
      return { canConfirm: false, reason: 'Chegada já confirmada' };
    }

    const eventDate = new Date(event.date);
    const now = new Date();
    const timeDiff = Math.abs(now - eventDate);
    const hoursDiff = timeDiff / (1000 * 60 * 60);

    // Permitir confirmação 2 horas antes até 4 horas depois do evento
    if (hoursDiff > 4 && now > eventDate) {
      return { canConfirm: false, reason: 'Prazo para confirmação de chegada expirado' };
    }

    if (hoursDiff > 2 && now < eventDate) {
      return { canConfirm: false, reason: 'Muito cedo para confirmar chegada' };
    }

    return { 
      canConfirm: true, 
      requiresLocation: !!event.coordinates,
      eventLocation: event.coordinates 
    };
  }
};

// Exportar o emissor de eventos para uso nos módulos
export { agendaEventEmitter };

// Exportação default
export default agendaService;