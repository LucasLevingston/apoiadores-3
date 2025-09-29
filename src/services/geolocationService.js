// Serviço de geolocalização para validar chegadas em eventos

export const GEOLOCATION_STATUS = {
  SUCCESS: 'success',
  ERROR: 'error',
  PERMISSION_DENIED: 'permission_denied',
  POSITION_UNAVAILABLE: 'position_unavailable',
  TIMEOUT: 'timeout',
  NOT_SUPPORTED: 'not_supported'
};

class GeolocationService {
  constructor() {
    this.defaultRadius = 100; // 100 metros de raio padrão
    this.timeout = 10000; // 10 segundos de timeout
    this.enableHighAccuracy = true;
  }

  // Verifica se geolocalização é suportada
  isSupported() {
    return 'geolocation' in navigator;
  }

  // Obtém posição atual do usuário
  async getCurrentPosition(options = {}) {
    return new Promise((resolve, reject) => {
      if (!this.isSupported()) {
        reject({
          status: GEOLOCATION_STATUS.NOT_SUPPORTED,
          message: 'Geolocalização não é suportada neste dispositivo'
        });
        return;
      }

      const config = {
        enableHighAccuracy: options.enableHighAccuracy ?? this.enableHighAccuracy,
        timeout: options.timeout ?? this.timeout,
        maximumAge: options.maximumAge ?? 60000 // 1 minuto
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            status: GEOLOCATION_STATUS.SUCCESS,
            position: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp
            }
          });
        },
        (error) => {
          let status;
          let message;

          switch (error.code) {
            case error.PERMISSION_DENIED:
              status = GEOLOCATION_STATUS.PERMISSION_DENIED;
              message = 'Permissão de localização negada pelo usuário';
              break;
            case error.POSITION_UNAVAILABLE:
              status = GEOLOCATION_STATUS.POSITION_UNAVAILABLE;
              message = 'Localização não disponível';
              break;
            case error.TIMEOUT:
              status = GEOLOCATION_STATUS.TIMEOUT;
              message = 'Timeout ao obter localização';
              break;
            default:
              status = GEOLOCATION_STATUS.ERROR;
              message = 'Erro desconhecido ao obter localização';
          }

          reject({
            status,
            message,
            error
          });
        },
        config
      );
    });
  }

  // Calcula distância entre duas coordenadas usando fórmula de Haversine
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Raio da Terra em metros
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distância em metros
  }

  // Verifica se usuário está dentro do raio do evento
  async verifyLocationForEvent(eventLocation, radius = null) {
    try {
      const currentLocation = await this.getCurrentPosition();
      
      if (currentLocation.status !== GEOLOCATION_STATUS.SUCCESS) {
        return {
          verified: false,
          status: currentLocation.status,
          message: currentLocation.message,
          distance: null,
          userLocation: null,
          eventLocation
        };
      }

      const distance = this.calculateDistance(
        currentLocation.position.latitude,
        currentLocation.position.longitude,
        eventLocation.latitude,
        eventLocation.longitude
      );

      const allowedRadius = radius || this.defaultRadius;
      const verified = distance <= allowedRadius;

      return {
        verified,
        status: GEOLOCATION_STATUS.SUCCESS,
        message: verified ? 
          `Localização verificada (${Math.round(distance)}m do evento)` :
          `Você está muito longe do evento (${Math.round(distance)}m de distância, máximo permitido: ${allowedRadius}m)`,
        distance: Math.round(distance),
        userLocation: currentLocation.position,
        eventLocation,
        allowedRadius
      };

    } catch (error) {
      return {
        verified: false,
        status: error.status || GEOLOCATION_STATUS.ERROR,
        message: error.message || 'Erro ao verificar localização',
        distance: null,
        userLocation: null,
        eventLocation
      };
    }
  }

  // Solicita permissão de localização
  async requestLocationPermission() {
    if (!this.isSupported()) {
      return {
        granted: false,
        status: GEOLOCATION_STATUS.NOT_SUPPORTED,
        message: 'Geolocalização não é suportada'
      };
    }

    try {
      const result = await navigator.permissions.query({ name: 'geolocation' });
      
      return {
        granted: result.state === 'granted',
        status: result.state,
        message: this.getPermissionMessage(result.state)
      };
    } catch (error) {
      // Fallback: tenta obter localização diretamente
      try {
        await this.getCurrentPosition({ timeout: 5000 });
        return {
          granted: true,
          status: 'granted',
          message: 'Permissão concedida'
        };
      } catch (locationError) {
        return {
          granted: false,
          status: locationError.status,
          message: locationError.message
        };
      }
    }
  }

  // Obtém mensagem de permissão
  getPermissionMessage(state) {
    switch (state) {
      case 'granted':
        return 'Permissão de localização concedida';
      case 'denied':
        return 'Permissão de localização negada';
      case 'prompt':
        return 'Permissão de localização será solicitada';
      default:
        return 'Status de permissão desconhecido';
    }
  }

  // Formata coordenadas para exibição
  formatCoordinates(latitude, longitude, precision = 6) {
    return {
      latitude: parseFloat(latitude.toFixed(precision)),
      longitude: parseFloat(longitude.toFixed(precision)),
      formatted: `${latitude.toFixed(precision)}, ${longitude.toFixed(precision)}`
    };
  }

  // Obtém endereço aproximado usando reverse geocoding (simulado)
  async getApproximateAddress(latitude, longitude) {
    // Em uma implementação real, você usaria uma API como Google Maps ou OpenStreetMap
    // Por enquanto, retornamos coordenadas formatadas
    return {
      address: `Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`,
      coordinates: this.formatCoordinates(latitude, longitude)
    };
  }

  // Monitora localização em tempo real (para eventos longos)
  watchPosition(callback, options = {}) {
    if (!this.isSupported()) {
      callback({
        status: GEOLOCATION_STATUS.NOT_SUPPORTED,
        message: 'Geolocalização não é suportada'
      });
      return null;
    }

    const config = {
      enableHighAccuracy: options.enableHighAccuracy ?? this.enableHighAccuracy,
      timeout: options.timeout ?? this.timeout,
      maximumAge: options.maximumAge ?? 30000 // 30 segundos
    };

    return navigator.geolocation.watchPosition(
      (position) => {
        callback({
          status: GEOLOCATION_STATUS.SUCCESS,
          position: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp
          }
        });
      },
      (error) => {
        let status;
        let message;

        switch (error.code) {
          case error.PERMISSION_DENIED:
            status = GEOLOCATION_STATUS.PERMISSION_DENIED;
            message = 'Permissão de localização negada';
            break;
          case error.POSITION_UNAVAILABLE:
            status = GEOLOCATION_STATUS.POSITION_UNAVAILABLE;
            message = 'Localização não disponível';
            break;
          case error.TIMEOUT:
            status = GEOLOCATION_STATUS.TIMEOUT;
            message = 'Timeout ao obter localização';
            break;
          default:
            status = GEOLOCATION_STATUS.ERROR;
            message = 'Erro ao obter localização';
        }

        callback({
          status,
          message,
          error
        });
      },
      config
    );
  }

  // Para monitoramento de localização
  clearWatch(watchId) {
    if (watchId && this.isSupported()) {
      navigator.geolocation.clearWatch(watchId);
    }
  }
}

// Instância singleton do serviço
const geolocationService = new GeolocationService();

export default geolocationService;