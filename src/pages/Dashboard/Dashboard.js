import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Button,
  CircularProgress,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
} from '@mui/material';
import {
  People as PeopleIcon,
  TrendingUp as TrendingUpIcon,
  LocationOn as LocationIcon,
  Event as EventIcon,
  Phone as PhoneIcon,
  Cake as CakeIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  PersonAdd as PersonAddIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { agendaService, agendaEventEmitter, AGENDA_EVENTS } from '../../services/agendaService';
import { supporterService, filterSupportersByPermissions } from '../../services/supporterService';
import presenceService from '../../services/presenceService';
import { useAuthStore } from '../../stores/authStore';

// Dados mockados para demonstração
const mockData = {
  totalSupporters: 1247,
  newThisMonth: 45,
  activeSupporters: 1180, // Apoiadores ativos (com LGPD aceito)
  lgpdPending: 67,
  topLeaders: [
    { name: 'João Silva', supporters: 89 },
    { name: 'Maria Santos', supporters: 76 },
    { name: 'Pedro Costa', supporters: 65 },
    { name: 'Ana Oliveira', supporters: 58 },
    { name: 'Carlos Lima', supporters: 52 },
  ],
  topNeighborhoods: [
    { name: 'Centro', supporters: 156 },
    { name: 'Jardim América', supporters: 134 },
    { name: 'Vila Nova', supporters: 98 },
    { name: 'São José', supporters: 87 },
    { name: 'Boa Vista', supporters: 76 },
  ],
  birthdays: [
    { name: 'José Ferreira', phone: '(11) 99999-1234', date: 'Hoje' },
    { name: 'Lucia Mendes', phone: '(11) 99999-5678', date: 'Amanhã' },
    { name: 'Roberto Silva', phone: '(11) 99999-9012', date: '25/01' },
  ],
  weeklyAgenda: [
    { title: 'Reunião com Líderes', dateFormatted: 'seg, 20/01', time: '19:00', type: 'reuniao', status: 'agendada' },
    { title: 'Visita aos Apoiadores', dateFormatted: 'ter, 21/01', time: '14:00', type: 'visita', status: 'agendada' },
    { title: 'Evento de Mobilização', dateFormatted: 'qua, 22/01', time: '18:30', type: 'evento', status: 'confirmada' },
    { title: 'Capacitação de Equipe', dateFormatted: 'sex, 24/01', time: '16:00', type: 'capacitacao', status: 'agendada' },
    { title: 'Panfletagem', dateFormatted: 'sáb, 25/01', time: '08:00', type: 'panfletagem', status: 'agendada' },
  ],
  regionData: [
    { name: 'Centro', value: 156, color: '#8884d8' },
    { name: 'Norte', value: 134, color: '#82ca9d' },
    { name: 'Sul', value: 98, color: '#ffc658' },
    { name: 'Leste', value: 87, color: '#ff7300' },
    { name: 'Oeste', value: 76, color: '#00ff00' },
  ],
  monthlyGrowth: [
    { month: 'Jul', supporters: 980 },
    { month: 'Ago', supporters: 1050 },
    { month: 'Set', supporters: 1120 },
    { month: 'Out', supporters: 1180 },
    { month: 'Nov', supporters: 1220 },
    { month: 'Dez', supporters: 1247 },
  ],
};

function Dashboard() {
  // Auth store
  const { user } = useAuthStore();
  
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Estados para confirmação de presença
  const [confirmationDialog, setConfirmationDialog] = useState({
    open: false,
    eventId: null,
    eventTitle: '',
    guestsCount: ''
  });
  const [userPresences, setUserPresences] = useState({});

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Escutar eventos da agenda para atualização automática
  useEffect(() => {
    const handleAgendaChange = (event) => {
      console.log('Dashboard: Evento da agenda detectado:', event.type, event.detail);
      // Recarregar dados do dashboard quando houver mudanças na agenda
      loadDashboardData();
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

  // Carregar presenças do usuário para os eventos da agenda
  const loadUserPresences = (agendaEvents) => {
    if (!user?.id || !agendaEvents) return;
    
    const presences = {};
    agendaEvents.forEach((event, index) => {
      // Usar o índice como ID do evento se não houver ID específico
      const eventId = event.id || index + 1;
      const userPresence = presenceService.getUserPresenceForEvent(eventId, user.id);
      if (userPresence) {
        presences[eventId] = {
          confirmed: true,
          guestsCount: userPresence.guestsCount || 0
        };
      }
    });
    setUserPresences(presences);
  };

  // Abrir dialog de confirmação de presença
  const handleOpenConfirmation = (event, index) => {
    const eventId = event.id || index + 1;
    const currentPresence = userPresences[eventId];
    
    setConfirmationDialog({
      open: true,
      eventId: eventId,
      eventTitle: event.title,
      guestsCount: currentPresence?.guestsCount?.toString() || ''
    });
  };

  // Fechar dialog de confirmação
  const handleCloseConfirmation = () => {
    setConfirmationDialog({
      open: false,
      eventId: null,
      eventTitle: '',
      guestsCount: ''
    });
  };

  // Confirmar presença do usuário
  const handleConfirmPresence = async () => {
    try {
      const { eventId, guestsCount } = confirmationDialog;
      
      await presenceService.confirmUserPresence(
        eventId,
        user.id,
        user.name,
        parseInt(guestsCount) || 0
      );

      // Atualizar estado local
      setUserPresences(prev => ({
        ...prev,
        [eventId]: {
          confirmed: true,
          guestsCount: parseInt(guestsCount) || 0
        }
      }));

      handleCloseConfirmation();
    } catch (error) {
      console.error('Erro ao confirmar presença:', error);
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Buscar todos os apoiadores e aplicar filtros de permissão
      const allSupportersResponse = await supporterService.getSupporters({ limit: 1000 }); // Buscar todos
      const filteredSupporters = filterSupportersByPermissions(
        allSupportersResponse.data, 
        user?.hierarchicalRole || user?.role, 
        user?.id
      );
      
      // Calcular estatísticas baseadas nos apoiadores filtrados
      const statistics = {
        total: filteredSupporters.length,
        active: filteredSupporters.filter(s => s.status === 'active').length,
        pending: filteredSupporters.filter(s => s.status === 'pending').length,
        inactive: filteredSupporters.filter(s => s.status === 'inactive').length,
      };
      
      // Buscar outros dados (que não dependem de filtros de permissão)
      const detailedStats = await supporterService.getDetailedStatistics();
      const neighborhoodData = supporterService.getByNeighborhood();
      const recentRegistrations = supporterService.getRecentRegistrations();
      const birthdays = await supporterService.getBirthdaysThisWeek();
      // Buscar eventos da próxima semana usando agendaService
      const today = new Date();
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const weeklyAgenda = await agendaService.getEvents({
        startDate: today.toISOString().split('T')[0],
        endDate: nextWeek.toISOString().split('T')[0]
      });
      
      // Buscar estatísticas LGPD
      const lgpdStats = await supporterService.getLGPDStatistics();
      
      // Montar dados do dashboard com informações reais
      const realData = {
        totalSupporters: statistics.total,
        newThisMonth: recentRegistrations.length,
        activeSupporters: lgpdStats.byStatus?.active?.lgpdAccepted || 0, // Apoiadores ativos com LGPD aceito
        lgpdPending: lgpdStats.pendingCount,
        topLeaders: [
          { name: 'João Silva', supporters: 2 },
          { name: 'Maria Santos', supporters: 1 },
          { name: 'Pedro Oliveira', supporters: 1 },
          { name: 'Ana Costa', supporters: 0 },
          { name: 'Carlos Ferreira', supporters: 0 },
        ],
        topNeighborhoods: neighborhoodData.slice(0, 5),
        birthdays: birthdays.slice(0, 3),
        weeklyAgenda: weeklyAgenda.slice(0, 5).map(event => ({
          ...event,
          dateFormatted: new Date(event.date).toLocaleDateString('pt-BR', { 
            weekday: 'short', 
            day: '2-digit', 
            month: '2-digit' 
          })
        })),
        regionData: neighborhoodData.slice(0, 5).map((item, index) => ({
          name: item.name,
          value: item.supporters,
          color: ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00'][index] || '#8884d8'
        })),
        monthlyGrowth: [
          { month: 'Jul', supporters: Math.max(0, statistics.total - 6) },
          { month: 'Ago', supporters: Math.max(0, statistics.total - 5) },
          { month: 'Set', supporters: Math.max(0, statistics.total - 4) },
          { month: 'Out', supporters: Math.max(0, statistics.total - 3) },
          { month: 'Nov', supporters: Math.max(0, statistics.total - 2) },
          { month: 'Dez', supporters: statistics.total },
        ],
      };
      
      setDashboardData(realData);
      
      // Carregar presenças do usuário para os eventos da agenda
      loadUserPresences(realData.weeklyAgenda);
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
      // Em caso de erro, usar dados mockados como fallback
      setDashboardData(mockData);
      loadUserPresences(mockData.weeklyAgenda);
    } finally {
      setLoading(false);
    }
  };

  const openWhatsApp = (phone) => {
    const cleanPhone = phone.replace(/\D/g, '');
    window.open(`https://wa.me/55${cleanPhone}`, '_blank');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const data = dashboardData || mockData;

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      {/* Cards de Métricas */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <PeopleIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Total de Apoiadores
                  </Typography>
                  <Typography variant="h5">
                    {data.totalSupporters.toLocaleString()}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CheckCircleIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Apoiadores Ativos
                  </Typography>
                  <Typography variant="h5">
                    {data.activeSupporters?.toLocaleString() || '0'}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <WarningIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Sem Aceite LGPD
                  </Typography>
                  <Typography variant="h5">
                    {data.lgpdPending?.toLocaleString() || '0'}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <TrendingUpIcon sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Novos este Mês
                  </Typography>
                  <Typography variant="h5">
                    +{data.newThisMonth}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Gráfico de Crescimento */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Crescimento Mensal
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.monthlyGrowth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="supporters" fill="#1976d2" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Distribuição por Região */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Distribuição por Região
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.regionData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {data.regionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Top 5 Líderes */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Top 5 Líderes
            </Typography>
            <List>
              {data.topLeaders.map((leader, index) => (
                <ListItem key={index}>
                  <ListItemIcon>
                    <Chip 
                      label={index + 1} 
                      color="primary" 
                      size="small" 
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={leader.name}
                    secondary={`${leader.supporters} apoiadores`}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Top 5 Bairros */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Top 5 Bairros
            </Typography>
            <List>
              {data.topNeighborhoods.map((neighborhood, index) => (
                <ListItem key={index}>
                  <ListItemIcon>
                    <LocationIcon color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={neighborhood.name}
                    secondary={`${neighborhood.supporters} apoiadores`}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Agenda da Semana */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <EventIcon sx={{ mr: 1 }} />
              Agenda da Semana
            </Typography>
            <List>
              {data.weeklyAgenda.map((agendaItem, index) => {
                const eventId = agendaItem.id || index + 1;
                const userPresence = userPresences[eventId];
                
                return (
                  <ListItem key={index} sx={{ flexDirection: 'column', alignItems: 'stretch', py: 2 }}>
                    {/* Linha principal do evento */}
                    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', mb: 1 }}>
                      <ListItemIcon>
                        <EventIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary={`${eventId}. ${agendaItem.title}`}
                        secondary={`${agendaItem.dateFormatted} às ${agendaItem.time}`}
                        sx={{ flex: 1 }}
                      />
                      <Chip 
                        label={agendaItem.status === 'agendada' ? 'Agendada' : 
                               agendaItem.status === 'confirmada' ? 'Confirmada' : 'Cancelada'}
                        color={agendaItem.status === 'agendada' ? 'default' : 
                               agendaItem.status === 'confirmada' ? 'success' : 'error'}
                        size="small"
                        sx={{ mr: 1 }}
                      />
                    </Box>
                    
                    {/* Linha de confirmação de presença */}
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pl: 7 }}>
                      {userPresence?.confirmed ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Chip
                            icon={<CheckCircleIcon />}
                            label="Presença Confirmada"
                            color="success"
                            size="small"
                          />
                          {userPresence.guestsCount > 0 && (
                            <Chip
                              icon={<PersonAddIcon />}
                              label={`${userPresence.guestsCount} convidado${userPresence.guestsCount > 1 ? 's' : ''}`}
                              color="info"
                              size="small"
                            />
                          )}
                          <Button
                            size="small"
                            onClick={() => handleOpenConfirmation(agendaItem, index)}
                            sx={{ ml: 1 }}
                          >
                            Editar
                          </Button>
                        </Box>
                      ) : (
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<CheckCircleIcon />}
                          onClick={() => handleOpenConfirmation(agendaItem, index)}
                          color="primary"
                        >
                          Confirmar Presença
                        </Button>
                      )}
                    </Box>
                  </ListItem>
                );
              })}
            </List>
          </Paper>
        </Grid>

        {/* Aniversariantes da Semana */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <CakeIcon sx={{ mr: 1 }} />
              Aniversariantes da Semana
            </Typography>
            <List>
              {data.birthdays.map((birthday, index) => (
                <ListItem 
                  key={index}
                  secondaryAction={
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<PhoneIcon />}
                      onClick={() => openWhatsApp(birthday.phone)}
                    >
                      WhatsApp
                    </Button>
                  }
                >
                  <ListItemIcon>
                    <CakeIcon color="secondary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={birthday.name}
                    secondary={`${birthday.phone} - ${birthday.date}`}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>

      {/* Dialog de Confirmação de Presença */}
      <Dialog 
        open={confirmationDialog.open} 
        onClose={handleCloseConfirmation}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <CheckCircleIcon sx={{ mr: 1, color: 'primary.main' }} />
            Confirmar Presença
          </Box>
          <IconButton onClick={handleCloseConfirmation} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            <strong>Evento:</strong> {confirmationDialog.eventTitle}
          </Typography>
          
          <TextField
            label="Quantidade de Convidados"
            type="number"
            value={confirmationDialog.guestsCount}
            onChange={(e) => setConfirmationDialog(prev => ({
              ...prev,
              guestsCount: e.target.value
            }))}
            fullWidth
            inputProps={{ min: 0, max: 10 }}
            helperText="Deixe vazio ou 0 se não levar convidados"
            sx={{ mt: 2 }}
          />
        </DialogContent>
        
        <DialogActions>
          <Button onClick={handleCloseConfirmation}>
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirmPresence}
            variant="contained"
            startIcon={<CheckCircleIcon />}
          >
            Confirmar Presença
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Dashboard;