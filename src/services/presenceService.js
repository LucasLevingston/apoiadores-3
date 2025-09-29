// Serviço para gerenciar registros de presença
class PresenceService {
  constructor() {
    this.storageKey = 'event_presences';
  }

  // Registrar presença de um participante
  registerPresence(eventId, participantData) {
    try {
      const presences = this.getEventPresences(eventId);
      
      // Verificar se já existe registro para este participante
      const existingIndex = presences.findIndex(p => 
        p.participantId === participantData.participantId || 
        p.cpf === participantData.cpf
      );

      const presenceRecord = {
        id: Date.now().toString(),
        eventId: parseInt(eventId),
        participantId: participantData.participantId,
        name: participantData.name,
        cpf: participantData.cpf,
        guestsCount: parseInt(participantData.guestsCount) || 0,
        registeredAt: new Date().toISOString(),
        location: participantData.location,
        eventDate: participantData.eventDate
      };

      if (existingIndex >= 0) {
        // Atualizar registro existente
        presences[existingIndex] = presenceRecord;
      } else {
        // Adicionar novo registro
        presences.push(presenceRecord);
      }

      this.saveEventPresences(eventId, presences);
      return presenceRecord;
    } catch (error) {
      console.error('Erro ao registrar presença:', error);
      throw new Error('Erro ao registrar presença');
    }
  }

  // Obter todas as presenças de um evento
  getEventPresences(eventId) {
    try {
      const allPresences = JSON.parse(localStorage.getItem(this.storageKey) || '{}');
      return allPresences[eventId] || [];
    } catch (error) {
      console.error('Erro ao carregar presenças:', error);
      return [];
    }
  }

  // Salvar presenças de um evento
  saveEventPresences(eventId, presences) {
    try {
      const allPresences = JSON.parse(localStorage.getItem(this.storageKey) || '{}');
      allPresences[eventId] = presences;
      localStorage.setItem(this.storageKey, JSON.stringify(allPresences));
    } catch (error) {
      console.error('Erro ao salvar presenças:', error);
      throw new Error('Erro ao salvar presenças');
    }
  }

  // Verificar se participante já registrou presença
  hasRegisteredPresence(eventId, participantId, cpf) {
    const presences = this.getEventPresences(eventId);
    return presences.some(p => 
      p.participantId === participantId || 
      p.cpf === cpf
    );
  }

  // Obter estatísticas de presença
  getPresenceStats(eventId) {
    const presences = this.getEventPresences(eventId);
    const totalParticipants = presences.length;
    const totalGuests = presences.reduce((sum, p) => sum + (p.guestsCount || 0), 0);
    
    return {
      totalParticipants,
      totalGuests,
      totalPresent: totalParticipants + totalGuests,
      presences
    };
  }

  // Obter relatório completo de presenças com participantes confirmados
  getFullPresenceReport(eventId, eventData) {
    try {
      const presences = this.getEventPresences(eventId);
      const confirmedParticipants = eventData?.participants?.filter(p => p.confirmed) || [];
      
      // Criar lista completa com participantes confirmados
      const fullReport = confirmedParticipants.map(participant => {
        // Procurar se há registro de presença para este participante
        const presenceRecord = presences.find(p => 
          p.participantId === participant.id || 
          p.participantId === participant.userId ||
          (p.name && participant.name && p.name.toLowerCase() === participant.name.toLowerCase())
        );

        return {
          participantId: participant.id || participant.userId,
          name: participant.name,
          expectedGuests: participant.companions || 0,
          totalExpected: (participant.companions || 0) + 1,
          isPresent: !!presenceRecord,
          actualGuests: presenceRecord ? presenceRecord.guestsCount : 0,
          totalActual: presenceRecord ? presenceRecord.guestsCount + 1 : 0,
          registeredAt: presenceRecord ? presenceRecord.registeredAt : null,
          cpf: presenceRecord ? presenceRecord.cpf : null,
          presenceRecord
        };
      });

      // Adicionar registros de presença que não correspondem a participantes confirmados
      const unmatched = presences.filter(presence => {
        return !confirmedParticipants.some(participant => 
          presence.participantId === participant.id || 
          presence.participantId === participant.userId ||
          (presence.name && participant.name && presence.name.toLowerCase() === participant.name.toLowerCase())
        );
      });

      unmatched.forEach(presence => {
        fullReport.push({
          participantId: presence.participantId,
          name: presence.name,
          expectedGuests: 0, // Não estava na lista de confirmados
          totalExpected: 0,
          isPresent: true,
          actualGuests: presence.guestsCount,
          totalActual: presence.guestsCount + 1,
          registeredAt: presence.registeredAt,
          cpf: presence.cpf,
          presenceRecord: presence,
          isUnexpected: true // Marca como presença não prevista
        });
      });

      return fullReport;
    } catch (error) {
      console.error('Erro ao gerar relatório completo:', error);
      return [];
    }
  }

  // Obter estatísticas completas do evento
  getFullEventStats(eventId, eventData) {
    const fullReport = this.getFullPresenceReport(eventId, eventData);
    
    const confirmedParticipants = fullReport.filter(r => !r.isUnexpected);
    const presentParticipants = fullReport.filter(r => r.isPresent);
    
    return {
      totalConfirmed: confirmedParticipants.length,
      totalExpectedGuests: confirmedParticipants.reduce((sum, r) => sum + r.expectedGuests, 0),
      totalExpectedPeople: confirmedParticipants.reduce((sum, r) => sum + r.totalExpected, 0),
      
      totalPresent: presentParticipants.length,
      totalActualGuests: presentParticipants.reduce((sum, r) => sum + r.actualGuests, 0),
      totalActualPeople: presentParticipants.reduce((sum, r) => sum + r.totalActual, 0),
      
      attendanceRate: confirmedParticipants.length > 0 ? 
        (presentParticipants.filter(r => !r.isUnexpected).length / confirmedParticipants.length * 100).toFixed(1) : 0,
      
      unexpectedPresences: fullReport.filter(r => r.isUnexpected).length
    };
  }

  // Exportar dados de presença para CSV
  exportToCSV(eventId, eventTitle = 'Evento', eventData = null) {
    const fullReport = this.getFullPresenceReport(eventId, eventData);
    
    if (fullReport.length === 0) {
      return null;
    }

    const headers = [
      'Nome', 
      'CPF', 
      'Convidados Previstos', 
      'Confirmação de Presença',
      'Convidados que Foram',
      'Total Previsto',
      'Total Real',
      'Data/Hora Registro'
    ];
    
    const rows = fullReport.map(r => [
      r.name || 'Não informado',
      r.cpf || 'Não informado',
      r.expectedGuests,
      r.isPresent ? 'Sim' : 'Não',
      r.actualGuests,
      r.totalExpected,
      r.totalActual,
      r.registeredAt ? new Date(r.registeredAt).toLocaleString('pt-BR') : 'Não registrado'
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    return csvContent;
  }

  // Buscar confirmação de presença do usuário para um evento específico
  getUserPresenceForEvent(eventId, userId) {
    try {
      const presences = this.getEventPresences(eventId);
      return presences.find(p => p.participantId === userId) || null;
    } catch (error) {
      console.error('Erro ao buscar presença do usuário:', error);
      return null;
    }
  }

  // Confirmar presença do usuário para um evento
  confirmUserPresence(eventId, userId, userName, guestsCount = 0) {
    try {
      const presenceData = {
        participantId: userId,
        name: userName,
        cpf: '', // CPF pode ser obtido do usuário se necessário
        guestsCount: parseInt(guestsCount) || 0,
        location: '',
        eventDate: new Date().toISOString()
      };

      return this.registerPresence(eventId, presenceData);
    } catch (error) {
      console.error('Erro ao confirmar presença:', error);
      throw new Error('Erro ao confirmar presença');
    }
  }

  // Limpar registros de presença de um evento
  clearEventPresences(eventId) {
    try {
      const allPresences = JSON.parse(localStorage.getItem(this.storageKey) || '{}');
      delete allPresences[eventId];
      localStorage.setItem(this.storageKey, JSON.stringify(allPresences));
    } catch (error) {
      console.error('Erro ao limpar presenças:', error);
      throw new Error('Erro ao limpar presenças');
    }
  }
}

const presenceService = new PresenceService();
export default presenceService;