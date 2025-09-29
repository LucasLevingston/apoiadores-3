// Serviço para funcionalidades de mapas e geolocalização
import { supporterService } from './supporterService';
import { agendaService } from './agendaService';

// Dados mock para coordenadas de apoiadores (em um sistema real, isso viria do banco de dados)
const mockCoordinates = {
  1: { lat: -9.9754, lng: -67.8249, address: 'Centro, Rio Branco - AC' },
  2: { lat: -9.9666, lng: -67.8045, address: 'Bosque, Rio Branco - AC' },
  3: { lat: -9.9580, lng: -67.8058, address: 'Cadeia Velha, Rio Branco - AC' },
  4: { lat: -9.9845, lng: -67.8456, address: 'Distrito Industrial, Rio Branco - AC' },
  5: { lat: -9.9712, lng: -67.8123, address: 'Placas, Rio Branco - AC' },
  6: { lat: -9.9689, lng: -67.8234, address: 'Vila Ivonete, Rio Branco - AC' },
  7: { lat: -9.9754, lng: -67.8249, address: 'Centro, Rio Branco - AC' },
  8: { lat: -7.6321, lng: -72.6753, address: 'Centro, Cruzeiro do Sul - AC' },
  9: { lat: -9.0661, lng: -70.7596, address: 'Centro, Sena Madureira - AC' },
  10: { lat: -9.9823, lng: -67.8345, address: 'Quinze, Rio Branco - AC' },
  11: { lat: -9.9567, lng: -67.8234, address: 'Aviário, Rio Branco - AC' },
  12: { lat: -9.9634, lng: -67.8156, address: 'Conjunto Tucumã, Rio Branco - AC' },
  13: { lat: -9.9789, lng: -67.8289, address: 'Estação Experimental, Rio Branco - AC' },
  14: { lat: -9.9712, lng: -67.8067, address: 'Sobral, Rio Branco - AC' },
  15: { lat: -9.9845, lng: -67.8123, address: 'Cidade Nova, Rio Branco - AC' }
};

// Coordenadas de eventos/agendas
const mockEventCoordinates = {
  1: { lat: -9.9754, lng: -67.8249, address: 'Centro Comunitário - Vila Nova, Rio Branco - AC' },
  2: { lat: -7.6321, lng: -72.6753, address: 'Rua das Flores, 123, Cruzeiro do Sul - AC' },
  3: { lat: -9.0661, lng: -70.7596, address: 'Praça Central, Sena Madureira - AC' }
};

export const mapService = {
  // Obter dados de apoiadores com coordenadas
  async getSupportersWithCoordinates() {
    try {
      const supporters = await supporterService.getSupporters();
      
      return supporters.map(supporter => ({
        ...supporter,
        coordinates: mockCoordinates[supporter.id] || {
          lat: -9.9754 + (Math.random() - 0.5) * 0.1,
          lng: -67.8249 + (Math.random() - 0.5) * 0.1,
          address: supporter.address || 'Endereço não informado'
        }
      }));
    } catch (error) {
      console.error('Erro ao obter apoiadores com coordenadas:', error);
      throw error;
    }
  },

  // Obter eventos com coordenadas
  async getEventsWithCoordinates() {
    try {
      const events = await agendaService.getEvents();
      
      return events.map(event => ({
        ...event,
        coordinates: mockEventCoordinates[event.id] || {
          lat: -9.9754 + (Math.random() - 0.5) * 0.1,
          lng: -67.8249 + (Math.random() - 0.5) * 0.1,
          address: event.location?.address || 'Local não informado'
        }
      }));
    } catch (error) {
      console.error('Erro ao obter eventos com coordenadas:', error);
      throw error;
    }
  },

  // Filtrar apoiadores por critérios
  filterSupporters(supporters, filters) {
    let filtered = [...supporters];

    if (filters.neighborhood) {
      filtered = filtered.filter(supporter => 
        supporter.neighborhood?.toLowerCase().includes(filters.neighborhood.toLowerCase())
      );
    }

    if (filters.street) {
      filtered = filtered.filter(supporter => 
        supporter.address?.toLowerCase().includes(filters.street.toLowerCase())
      );
    }

    if (filters.region) {
      filtered = filtered.filter(supporter => 
        supporter.region === filters.region
      );
    }

    if (filters.leader) {
      filtered = filtered.filter(supporter => 
        supporter.leader?.toLowerCase().includes(filters.leader.toLowerCase())
      );
    }

    if (filters.coordinator) {
      filtered = filtered.filter(supporter => 
        supporter.coordinator?.toLowerCase().includes(filters.coordinator.toLowerCase())
      );
    }

    if (filters.status) {
      filtered = filtered.filter(supporter => 
        supporter.status === filters.status
      );
    }

    return filtered;
  },

  // Obter apoiadores confirmados para um evento específico
  async getSupportersConfirmedForEvent(eventId) {
    try {
      const event = await agendaService.getEventById(eventId);
      if (!event || !event.participants) {
        return [];
      }

      const confirmedParticipants = event.participants.filter(p => p.confirmed);
      const supporters = await this.getSupportersWithCoordinates();
      
      return supporters.filter(supporter => 
        confirmedParticipants.some(p => p.id === supporter.id)
      );
    } catch (error) {
      console.error('Erro ao obter apoiadores confirmados:', error);
      throw error;
    }
  },

  // Calcular densidade de apoiadores por área
  calculateDensityData(supporters) {
    const densityMap = {};
    
    supporters.forEach(supporter => {
      const key = `${Math.round(supporter.coordinates.lat * 100)}_${Math.round(supporter.coordinates.lng * 100)}`;
      densityMap[key] = (densityMap[key] || 0) + 1;
    });

    return Object.entries(densityMap).map(([key, count]) => {
      const [lat, lng] = key.split('_').map(coord => parseInt(coord) / 100);
      return {
        lat,
        lng,
        count,
        intensity: Math.min(count / 5, 1) // Normalizar intensidade
      };
    });
  },

  // Agrupar apoiadores por concentração
  groupSupportersByArea(supporters, radius = 0.01) {
    const groups = [];
    const processed = new Set();

    supporters.forEach((supporter, index) => {
      if (processed.has(index)) return;

      const group = {
        center: supporter.coordinates,
        supporters: [supporter],
        count: 1
      };

      supporters.forEach((otherSupporter, otherIndex) => {
        if (index === otherIndex || processed.has(otherIndex)) return;

        const distance = this.calculateDistance(
          supporter.coordinates,
          otherSupporter.coordinates
        );

        if (distance <= radius) {
          group.supporters.push(otherSupporter);
          group.count++;
          processed.add(otherIndex);
        }
      });

      processed.add(index);
      groups.push(group);
    });

    return groups;
  },

  // Calcular distância entre duas coordenadas
  calculateDistance(coord1, coord2) {
    const R = 6371; // Raio da Terra em km
    const dLat = this.deg2rad(coord2.lat - coord1.lat);
    const dLng = this.deg2rad(coord2.lng - coord1.lng);
    
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(coord1.lat)) * Math.cos(this.deg2rad(coord2.lat)) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  },

  deg2rad(deg) {
    return deg * (Math.PI/180);
  },

  // Obter estatísticas do mapa
  getMapStatistics(supporters, events) {
    const stats = {
      totalSupporters: supporters.length,
      totalEvents: events.length,
      supportersByRegion: {},
      supportersByStatus: {},
      eventsByStatus: {},
      confirmedParticipants: 0
    };

    // Estatísticas de apoiadores
    supporters.forEach(supporter => {
      const region = supporter.region || 'Não informado';
      const status = supporter.status || 'Ativo';
      
      stats.supportersByRegion[region] = (stats.supportersByRegion[region] || 0) + 1;
      stats.supportersByStatus[status] = (stats.supportersByStatus[status] || 0) + 1;
    });

    // Estatísticas de eventos
    events.forEach(event => {
      const status = event.status || 'Agendada';
      stats.eventsByStatus[status] = (stats.eventsByStatus[status] || 0) + 1;
      
      if (event.participants) {
        stats.confirmedParticipants += event.participants.filter(p => p.confirmed).length;
      }
    });

    return stats;
  },

  // Geocodificar endereço usando OpenStreetMap Nominatim
  async geocodeAddress(address) {
    try {
      // Adicionar "Brasil" ao endereço se não estiver presente
      const searchAddress = address.toLowerCase().includes('brasil') ? address : `${address}, Brasil`;
      
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchAddress)}&limit=1&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'Apoiadores-App/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Erro na requisição de geocodificação');
      }

      const data = await response.json();
      
      if (data && data.length > 0) {
        const result = data[0];
        return {
          lat: parseFloat(result.lat),
          lng: parseFloat(result.lon),
          address: result.display_name,
          details: {
            city: result.address?.city || result.address?.town || result.address?.village,
            state: result.address?.state,
            country: result.address?.country,
            postcode: result.address?.postcode,
            neighborhood: result.address?.neighbourhood || result.address?.suburb
          }
        };
      } else {
        // Fallback para coordenadas de São Paulo se não encontrar
        console.warn('Endereço não encontrado, usando coordenadas padrão de São Paulo');
        return {
          lat: -23.5505,
          lng: -46.6333,
          address: address,
          details: {
            city: 'São Paulo',
            state: 'SP',
            country: 'Brasil'
          }
        };
      }
    } catch (error) {
      console.error('Erro na geocodificação:', error);
      // Fallback para coordenadas de São Paulo em caso de erro
      return {
        lat: -23.5505,
        lng: -46.6333,
        address: address,
        details: {
          city: 'São Paulo',
          state: 'SP',
          country: 'Brasil'
        }
      };
    }
  },

  // Geocodificação reversa - obter endereço a partir de coordenadas
  async reverseGeocode(lat, lng) {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'Apoiadores-App/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Erro na requisição de geocodificação reversa');
      }

      const data = await response.json();
      
      if (data) {
        return {
          address: data.display_name,
          details: {
            city: data.address?.city || data.address?.town || data.address?.village,
            state: data.address?.state,
            country: data.address?.country,
            postcode: data.address?.postcode,
            neighborhood: data.address?.neighbourhood || data.address?.suburb,
            road: data.address?.road,
            house_number: data.address?.house_number
          }
        };
      } else {
        throw new Error('Endereço não encontrado para as coordenadas fornecidas');
      }
    } catch (error) {
      console.error('Erro na geocodificação reversa:', error);
      throw error;
    }
  },

  // Geocodificar múltiplos endereços em lote
  async geocodeAddressBatch(addresses, delay = 1000) {
    const results = [];
    
    for (let i = 0; i < addresses.length; i++) {
      try {
        const result = await this.geocodeAddress(addresses[i]);
        results.push({
          originalAddress: addresses[i],
          ...result
        });
        
        // Delay entre requisições para respeitar os limites da API
        if (i < addresses.length - 1) {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } catch (error) {
        console.error(`Erro ao geocodificar endereço ${addresses[i]}:`, error);
        results.push({
          originalAddress: addresses[i],
          error: error.message,
          lat: -23.5505,
          lng: -46.6333,
          address: addresses[i]
        });
      }
    }
    
    return results;
  },

  // Obter regiões disponíveis
  getAvailableRegions(supporters) {
    const regions = new Set();
    supporters.forEach(supporter => {
      if (supporter.region) {
        regions.add(supporter.region);
      }
    });
    return Array.from(regions).sort();
  },

  // Obter bairros disponíveis
  getAvailableNeighborhoods(supporters) {
    const neighborhoods = new Set();
    supporters.forEach(supporter => {
      if (supporter.neighborhood) {
        neighborhoods.add(supporter.neighborhood);
      }
    });
    return Array.from(neighborhoods).sort();
  },

  // Obter líderes disponíveis
  getAvailableLeaders(supporters) {
    const leaders = new Set();
    supporters.forEach(supporter => {
      if (supporter.leader) {
        leaders.add(supporter.leader);
      }
    });
    return Array.from(leaders).sort();
  },

  // Obter coordenadores disponíveis
  getAvailableCoordinators(supporters) {
    const coordinators = new Set();
    supporters.forEach(supporter => {
      if (supporter.coordinator) {
        coordinators.add(supporter.coordinator);
      }
    });
    return Array.from(coordinators).sort();
  },

  // Atualizar coordenadas de eventos baseado em seus endereços
  async updateEventCoordinates(eventId) {
    try {
      const event = await agendaService.getEventById(eventId);
      if (!event || !event.location?.address) {
        throw new Error('Evento ou endereço não encontrado');
      }

      const coordinates = await this.geocodeAddress(event.location.address);
      
      // Atualizar coordenadas mock (em um sistema real, isso salvaria no banco de dados)
      mockEventCoordinates[eventId] = {
        lat: coordinates.lat,
        lng: coordinates.lng,
        address: coordinates.address,
        details: coordinates.details
      };

      return {
        eventId,
        coordinates: mockEventCoordinates[eventId],
        success: true
      };
    } catch (error) {
      console.error('Erro ao atualizar coordenadas do evento:', error);
      return {
        eventId,
        error: error.message,
        success: false
      };
    }
  },

  // Atualizar coordenadas de todos os eventos
  async updateAllEventCoordinates() {
    try {
      const events = await agendaService.getEvents();
      const results = [];

      for (const event of events) {
        if (event.location?.address) {
          const result = await this.updateEventCoordinates(event.id);
          results.push(result);
          
          // Delay entre requisições
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      return {
        total: events.length,
        updated: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        results
      };
    } catch (error) {
      console.error('Erro ao atualizar coordenadas de todos os eventos:', error);
      throw error;
    }
  },

  // Obter localização atual do usuário
  async getCurrentLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocalização não é suportada pelo navegador'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          try {
            const addressInfo = await this.reverseGeocode(latitude, longitude);
            resolve({
              lat: latitude,
              lng: longitude,
              accuracy: position.coords.accuracy,
              ...addressInfo
            });
          } catch (error) {
            // Retornar apenas coordenadas se a geocodificação reversa falhar
            resolve({
              lat: latitude,
              lng: longitude,
              accuracy: position.coords.accuracy,
              address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
            });
          }
        },
        (error) => {
          let errorMessage = 'Erro ao obter localização';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Permissão de localização negada pelo usuário';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Informações de localização não disponíveis';
              break;
            case error.TIMEOUT:
              errorMessage = 'Tempo limite para obter localização excedido';
              break;
          }
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutos
        }
      );
    });
  },

  // Calcular rota entre dois pontos (simulado)
  async calculateRoute(origin, destination) {
    try {
      // Em um sistema real, isso usaria uma API de roteamento
      const distance = this.calculateDistance(origin, destination);
      const estimatedTime = Math.round(distance * 60 / 40); // Assumindo 40 km/h de velocidade média
      
      return {
        distance: distance.toFixed(2),
        duration: estimatedTime,
        origin,
        destination,
        waypoints: [origin, destination] // Rota simplificada
      };
    } catch (error) {
      console.error('Erro ao calcular rota:', error);
      throw error;
    }
  }
};