import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Switch,
  FormControlLabel,
  Chip,
  Card,
  CardContent,
  Divider,
  IconButton,
  Tooltip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  CircularProgress
} from '@mui/material';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  LayersControl,
  FeatureGroup
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  FilterList as FilterIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Person as PersonIcon,
  Event as EventIcon,
  Phone as PhoneIcon,
  WhatsApp as WhatsAppIcon,
  LocationOn as LocationIcon,
  Analytics as AnalyticsIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { mapService } from '../../services/mapService';
import { agendaService, agendaEventEmitter, AGENDA_EVENTS } from '../../services/agendaService';
import { filterSupportersByPermissions } from '../../services/supporterService';
import { useAuthStore } from '../../stores/authStore';

// Configurar ícones do Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Ícones personalizados
const supporterIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 41" width="25" height="41">
      <path fill="#2196F3" stroke="#fff" stroke-width="2" d="M12.5 0C5.6 0 0 5.6 0 12.5c0 12.5 12.5 28.5 12.5 28.5s12.5-16 12.5-28.5C25 5.6 19.4 0 12.5 0zm0 17c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5 4.5 2 4.5 4.5-2 4.5-4.5 4.5z"/>
    </svg>
  `),
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [0, -41]
});

const eventIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 41" width="25" height="41">
      <path fill="#FF5722" stroke="#fff" stroke-width="2" d="M12.5 0C5.6 0 0 5.6 0 12.5c0 12.5 12.5 28.5 12.5 28.5s12.5-16 12.5-28.5C25 5.6 19.4 0 12.5 0zm0 17c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5 4.5 2 4.5 4.5-2 4.5-4.5 4.5z"/>
    </svg>
  `),
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [0, -41]
});

const Maps = () => {
  // Auth store
  const { user } = useAuthStore();
  
  // Estados principais
  const [supporters, setSupporters] = useState([]);
  const [events, setEvents] = useState([]);
  const [filteredSupporters, setFilteredSupporters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapCenter] = useState([-9.9754, -67.8249]); // Rio Branco, AC
  const [mapZoom] = useState(12);

  // Estados de filtros
  const [filters, setFilters] = useState({
    neighborhood: '',
    street: '',
    region: '',
    leader: '',
    status: '',
    eventStatus: ''
  });

  // Estados de camadas
  const [layers, setLayers] = useState({
    supporters: true,
    events: true,
    density: false,
    concentration: false
  });

  // Estados de UI
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statsDialogOpen, setStatsDialogOpen] = useState(false);
  const [selectedSupporter, setSelectedSupporter] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Estados de dados processados
  const [densityData, setDensityData] = useState([]);
  const [concentrationGroups, setConcentrationGroups] = useState([]);
  const [mapStats, setMapStats] = useState({});
  const [availableOptions, setAvailableOptions] = useState({
    regions: [],
    neighborhoods: [],
    leaders: []
  });

  const mapRef = useRef();

  // Carregar dados iniciais
  useEffect(() => {
    loadMapData();
  }, []);

  // Escutar eventos da agenda para atualização automática
  useEffect(() => {
    const handleAgendaChange = (event) => {
      console.log('Maps: Evento da agenda detectado:', event.type, event.detail);
      // Recarregar dados do mapa quando houver mudanças na agenda
      loadMapData();
    };

    // Registrar listeners para todos os tipos de eventos da agenda
    agendaEventEmitter.on(AGENDA_EVENTS.EVENT_CREATED, handleAgendaChange);
    agendaEventEmitter.on(AGENDA_EVENTS.EVENT_UPDATED, handleAgendaChange);
    agendaEventEmitter.on(AGENDA_EVENTS.EVENT_DELETED, handleAgendaChange);
    agendaEventEmitter.on(AGENDA_EVENTS.EVENT_STATUS_CHANGED, handleAgendaChange);
    agendaEventEmitter.on(AGENDA_EVENTS.PARTICIPATION_CHANGED, handleAgendaChange);

    // Cleanup: remover listeners quando o componente for desmontado
    return () => {
      agendaEventEmitter.off(AGENDA_EVENTS.EVENT_CREATED, handleAgendaChange);
      agendaEventEmitter.off(AGENDA_EVENTS.EVENT_UPDATED, handleAgendaChange);
      agendaEventEmitter.off(AGENDA_EVENTS.EVENT_DELETED, handleAgendaChange);
      agendaEventEmitter.off(AGENDA_EVENTS.EVENT_STATUS_CHANGED, handleAgendaChange);
      agendaEventEmitter.off(AGENDA_EVENTS.PARTICIPATION_CHANGED, handleAgendaChange);
    };
  }, []);

  // Aplicar filtros
  useEffect(() => {
    applyFilters();
  }, [supporters, filters]);

  // Processar dados de densidade e concentração
  useEffect(() => {
    if (filteredSupporters.length > 0) {
      const density = mapService.calculateDensityData(filteredSupporters);
      const concentration = mapService.groupSupportersByArea(filteredSupporters);
      
      setDensityData(density);
      setConcentrationGroups(concentration);
    }
  }, [filteredSupporters]);

  const loadMapData = async () => {
    try {
      setLoading(true);
      
      const [supportersData, eventsData] = await Promise.all([
        mapService.getSupportersWithCoordinates(),
        mapService.getEventsWithCoordinates()
      ]);

      // Aplicar filtro de permissões hierárquicas
      // Se não há usuário logado, usar admin temporário para teste
      const currentUser = user || { id: 1, role: 'admin', hierarchicalRole: 'admin' };
      const filteredSupportersData = filterSupportersByPermissions(
        supportersData, 
        currentUser?.hierarchicalRole || currentUser?.role, 
        currentUser?.id
      );

      setSupporters(filteredSupportersData);
      setEvents(eventsData);





      // Calcular estatísticas
      const stats = mapService.getMapStatistics(filteredSupportersData, eventsData);
      setMapStats(stats);

      // Obter opções disponíveis para filtros
      setAvailableOptions({
        regions: mapService.getAvailableRegions(filteredSupportersData),
        neighborhoods: mapService.getAvailableNeighborhoods(filteredSupportersData),
        leaders: mapService.getAvailableLeaders(filteredSupportersData)
      });

    } catch (error) {
      console.error('Erro ao carregar dados do mapa:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = async () => {
    try {
      let filtered = supporters;

      // Aplicar filtros básicos
      filtered = mapService.filterSupporters(supporters, filters);

      // Filtro por status do evento - filtra eventos exibidos no mapa
      if (filters.eventStatus) {
        const filteredEvents = events.filter(event => event.status === filters.eventStatus);
        setEvents(filteredEvents);
      }

      setFilteredSupporters(filtered);
    } catch (error) {
      console.error('Erro ao aplicar filtros:', error);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleLayerToggle = (layer) => {
    setLayers(prev => ({
      ...prev,
      [layer]: !prev[layer]
    }));
  };

  const clearFilters = () => {
    setFilters({
      neighborhood: '',
      street: '',
      region: '',
      leader: '',
      status: '',
      eventStatus: ''
    });
  };

  const openWhatsApp = (phone) => {
    if (phone) {
      const cleanPhone = phone.replace(/\D/g, '');
      window.open(`https://wa.me/55${cleanPhone}`, '_blank');
    }
  };



  const renderSupporterTooltip = (supporter) => (
    <Popup>
      <Box sx={{ minWidth: 200 }}>
        <Typography variant="h6" gutterBottom>
          {supporter.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Função:</strong> {supporter.role || 'Apoiador'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Telefone:</strong> {supporter.phone || 'Não informado'}
        </Typography>
        {supporter.leader && (
          <Typography variant="body2" color="text.secondary">
            <strong>Líder:</strong> {supporter.leader}
          </Typography>
        )}
        <Typography variant="body2" color="text.secondary">
          <strong>Status:</strong> {supporter.status || 'Ativo'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Endereço:</strong> {supporter.coordinates?.address || 'Não informado'}
        </Typography>
        {supporter.phone && (
          <Box sx={{ mt: 1 }}>
            <Button
              size="small"
              startIcon={<WhatsAppIcon />}
              onClick={() => openWhatsApp(supporter.phone)}
              color="success"
            >
              WhatsApp
            </Button>
          </Box>
        )}
      </Box>
    </Popup>
  );

  const renderEventTooltip = (event) => (
    <Popup>
      <Box sx={{ minWidth: 200 }}>
        <Typography variant="h6" gutterBottom>
          {event.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Data:</strong> {new Date(event.date).toLocaleDateString('pt-BR')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Horário:</strong> {event.time}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Local:</strong> {event.location?.name || 'Local não informado'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Status:</strong> {event.status || 'Agendada'}
        </Typography>
        {event.participants && (
          <Typography variant="body2" color="text.secondary">
            <strong>Confirmados:</strong> {event.participants.filter(p => p.confirmed).length} de {event.participants.length}
          </Typography>
        )}
        <Typography variant="body2" color="text.secondary">
          <strong>Endereço:</strong> {event.location?.address || event.coordinates?.address || 'Não informado'}
        </Typography>
      </Box>
    </Popup>
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Mapas e Visualização
      </Typography>

      {/* Controles superiores */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item>
            <Button
              variant="outlined"
              startIcon={<FilterIcon />}
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              Filtros
            </Button>
          </Grid>
          <Grid item>
            <Button
              variant="outlined"
              startIcon={<AnalyticsIcon />}
              onClick={() => setStatsDialogOpen(true)}
            >
              Estatísticas
            </Button>
          </Grid>
          <Grid item>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadMapData}
            >
              Atualizar
            </Button>
          </Grid>
          <Grid item xs>
            <Box display="flex" gap={1} flexWrap="wrap">
              <Chip
                label={`${filteredSupporters.length} Apoiadores`}
                color="primary"
                size="small"
              />
              <Chip
                label={`${events.length} Eventos`}
                color="secondary"
                size="small"
              />
            </Box>
          </Grid>
        </Grid>

        {/* Controles de camadas */}
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Camadas:
          </Typography>
          <Box display="flex" gap={2} flexWrap="wrap">
            <FormControlLabel
              control={
                <Switch
                  checked={layers.supporters}
                  onChange={() => handleLayerToggle('supporters')}
                />
              }
              label="Apoiadores"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={layers.events}
                  onChange={() => handleLayerToggle('events')}
                />
              }
              label="Eventos"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={layers.density}
                  onChange={() => handleLayerToggle('density')}
                />
              }
              label="Densidade"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={layers.concentration}
                  onChange={() => handleLayerToggle('concentration')}
                />
              }
              label="Concentração"
            />
          </Box>
        </Box>
      </Paper>



      {/* Painel de filtros */}
      {filtersOpen && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Filtros
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Região</InputLabel>
                <Select
                  value={filters.region}
                  onChange={(e) => handleFilterChange('region', e.target.value)}
                  label="Região"
                >
                  <MenuItem value="">Todas</MenuItem>
                  {availableOptions.regions.map(region => (
                    <MenuItem key={region} value={region}>{region}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Bairro</InputLabel>
                <Select
                  value={filters.neighborhood}
                  onChange={(e) => handleFilterChange('neighborhood', e.target.value)}
                  label="Bairro"
                >
                  <MenuItem value="">Todos</MenuItem>
                  {availableOptions.neighborhoods.map(neighborhood => (
                    <MenuItem key={neighborhood} value={neighborhood}>{neighborhood}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Rua"
                value={filters.street}
                onChange={(e) => handleFilterChange('street', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Líder</InputLabel>
                <Select
                  value={filters.leader}
                  onChange={(e) => handleFilterChange('leader', e.target.value)}
                  label="Líder"
                >
                  <MenuItem value="">Todos</MenuItem>
                  {availableOptions.leaders.map(leader => (
                    <MenuItem key={leader} value={leader}>{leader}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  label="Status"
                >
                  <MenuItem value="">Todos</MenuItem>
                  <MenuItem value="Ativo">Ativo</MenuItem>
                  <MenuItem value="Inativo">Inativo</MenuItem>
                  <MenuItem value="Pendente">Pendente</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Status do Evento</InputLabel>
                <Select
                  value={filters.eventStatus}
                  onChange={(e) => handleFilterChange('eventStatus', e.target.value)}
                  label="Status do Evento"
                >
                  <MenuItem value="">Todos</MenuItem>
                  <MenuItem value="Agendado">Agendado</MenuItem>
                  <MenuItem value="Em Andamento">Em Andamento</MenuItem>
                  <MenuItem value="Concluído">Concluído</MenuItem>
                  <MenuItem value="Cancelado">Cancelado</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Button
                fullWidth
                variant="outlined"
                onClick={clearFilters}
                sx={{ height: '40px' }}
              >
                Limpar Filtros
              </Button>
            </Grid>
          </Grid>

        </Paper>
      )}

      {/* Mapa */}
      <Paper sx={{ height: '600px', overflow: 'hidden' }}>
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: '100%', width: '100%' }}
          ref={mapRef}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Marcadores de apoiadores */}
          {layers.supporters && filteredSupporters && filteredSupporters.length > 0 && filteredSupporters.map(supporter => (
            supporter.coordinates && supporter.coordinates.lat && supporter.coordinates.lng ? (
              <Marker
                key={`supporter-${supporter.id}`}
                position={[supporter.coordinates.lat, supporter.coordinates.lng]}
                icon={supporterIcon}
              >
                {renderSupporterTooltip(supporter)}
              </Marker>
            ) : null
          ))}

          {/* Marcadores de eventos */}
          {layers.events && events && events.length > 0 && events.map(event => (
            event.coordinates && event.coordinates.lat && event.coordinates.lng ? (
              <Marker
                key={`event-${event.id}`}
                position={[event.coordinates.lat, event.coordinates.lng]}
                icon={eventIcon}
              >
                {renderEventTooltip(event)}
              </Marker>
            ) : null
          ))}

          {/* Camada de densidade */}
          {layers.density && densityData.map((point, index) => (
            <Circle
              key={`density-${index}`}
              center={[point.lat, point.lng]}
              radius={point.count * 100}
              fillColor="#FF5722"
              fillOpacity={point.intensity * 0.3}
              stroke={false}
            />
          ))}

          {/* Camada de concentração */}
          {layers.concentration && concentrationGroups.map((group, index) => (
            <Circle
              key={`concentration-${index}`}
              center={[group.center.lat, group.center.lng]}
              radius={group.count * 50}
              fillColor="#2196F3"
              fillOpacity={0.2}
              color="#2196F3"
              weight={2}
            >
              <Popup>
                <Box>
                  <Typography variant="subtitle1">
                    Concentração: {group.count} apoiadores
                  </Typography>
                  <List dense>
                    {group.supporters.slice(0, 5).map(supporter => (
                      <ListItem key={supporter.id} disablePadding>
                        <ListItemText primary={supporter.name} />
                      </ListItem>
                    ))}
                    {group.supporters.length > 5 && (
                      <ListItem disablePadding>
                        <ListItemText primary={`... e mais ${group.supporters.length - 5}`} />
                      </ListItem>
                    )}
                  </List>
                </Box>
              </Popup>
            </Circle>
          ))}
        </MapContainer>
      </Paper>

      {/* Dialog de estatísticas */}
      <Dialog
        open={statsDialogOpen}
        onClose={() => setStatsDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Estatísticas do Mapa</DialogTitle>
        <DialogContent>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Apoiadores
                  </Typography>
                  <Typography variant="h4" color="primary">
                    {mapStats.totalSupporters}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total de apoiadores
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Eventos
                  </Typography>
                  <Typography variant="h4" color="secondary">
                    {mapStats.totalEvents}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total de eventos
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Por Região
              </Typography>
              {Object.entries(mapStats.supportersByRegion || {}).map(([region, count]) => (
                <Chip
                  key={region}
                  label={`${region}: ${count}`}
                  sx={{ mr: 1, mb: 1 }}
                />
              ))}
            </Grid>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Por Status
              </Typography>
              {Object.entries(mapStats.supportersByStatus || {}).map(([status, count]) => (
                <Chip
                  key={status}
                  label={`${status}: ${count}`}
                  sx={{ mr: 1, mb: 1 }}
                  color={status === 'Ativo' ? 'success' : 'default'}
                />
              ))}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStatsDialogOpen(false)}>
            Fechar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Maps;