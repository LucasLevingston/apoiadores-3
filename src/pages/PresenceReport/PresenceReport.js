import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Container,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Grid,
  Divider
} from '@mui/material';
import {
  Download as DownloadIcon,
  People as PeopleIcon,
  Event as EventIcon,
  PersonAdd as PersonAddIcon
} from '@mui/icons-material';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import agendaService from '../../services/agendaService';
import presenceService from '../../services/presenceService';

const PresenceReport = () => {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [presences, setPresences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalParticipants: 0,
    totalGuests: 0,
    totalPresences: 0
  });

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadPresences();
    }
  }, [selectedEventId]);

  const loadEvents = async () => {
    try {
      const eventsData = await agendaService.getEvents();
      setEvents(eventsData);
      setLoading(false);
    } catch (error) {
      console.error('Erro ao carregar eventos:', error);
      setLoading(false);
    }
  };

  const loadPresences = () => {
    try {
      const selectedEvent = events.find(e => e.id === parseInt(selectedEventId));
      if (!selectedEvent) return;
      
      const fullReport = presenceService.getFullPresenceReport(selectedEventId, selectedEvent);
      setPresences(fullReport);
      
      // Calcular estatísticas usando o novo método
      const fullStats = presenceService.getFullEventStats(selectedEventId, selectedEvent);
      setStats(fullStats);
    } catch (error) {
      console.error('Erro ao carregar presenças:', error);
    }
  };

  const handleExportCSV = () => {
    if (!selectedEventId || presences.length === 0) return;
    
    const selectedEvent = events.find(e => e.id === parseInt(selectedEventId));
    presenceService.exportFullReportToCSV(selectedEventId, selectedEvent);
  };

  const formatDateTime = (dateString) => {
    try {
      return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: ptBR });
    } catch {
      return 'Data inválida';
    }
  };

  const selectedEvent = events.find(e => e.id === parseInt(selectedEventId));

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Typography>Carregando...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Relatório de Presenças
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Visualize e gerencie as presenças confirmadas nos eventos
        </Typography>
      </Box>

      <Card sx={{ mb: 4 }}>
        <CardContent>
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Selecione um Evento</InputLabel>
            <Select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              label="Selecione um Evento"
            >
              {events.map((event) => (
                <MenuItem key={event.id} value={event.id}>
                  {event.title} - {formatDateTime(event.date)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedEvent && (
            <Box>
              <Typography variant="h6" gutterBottom>
                {selectedEvent.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {formatDateTime(selectedEvent.date)}
              </Typography>
              {selectedEvent.location && (
                <Typography variant="body2" color="text.secondary">
                  {typeof selectedEvent.location === 'string' ? selectedEvent.location : selectedEvent.location.address || 'Local não informado'}
                </Typography>
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {selectedEventId && (
        <>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <PeopleIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                  <Typography variant="h4" color="primary.main">
                    {stats.totalConfirmed}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Confirmados
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <PersonAddIcon sx={{ fontSize: 40, color: 'info.main', mb: 1 }} />
                  <Typography variant="h4" color="info.main">
                    {stats.totalExpectedGuests}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Convidados Previstos
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <EventIcon sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
                  <Typography variant="h4" color="success.main">
                    {stats.totalPresent}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Presentes
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <PersonAddIcon sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
                  <Typography variant="h4" color="secondary.main">
                    {stats.totalActualGuests}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Convidados que Foram
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6">
                  Lista de Presenças
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  onClick={handleExportCSV}
                  disabled={presences.length === 0}
                >
                  Exportar CSV
                </Button>
              </Box>

              {presences.length === 0 ? (
                <Alert severity="info">
                  Nenhuma presença registrada para este evento ainda.
                </Alert>
              ) : (
                <TableContainer component={Paper} variant="outlined">
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Nome</TableCell>
                        <TableCell>CPF</TableCell>
                        <TableCell align="center">Convidados Previstos</TableCell>
                        <TableCell align="center">Confirmação de Presença</TableCell>
                        <TableCell align="center">Convidados que Foram</TableCell>
                        <TableCell>Data/Hora Registro</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {presences.map((presence, index) => (
                        <TableRow key={presence.id || `participant-${index}`}>
                          <TableCell>{presence.name}</TableCell>
                          <TableCell>{presence.cpf || 'Não informado'}</TableCell>
                          <TableCell align="center">
                            <Chip 
                              label={presence.expectedGuests} 
                              size="small" 
                              color="primary"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Chip 
                              label={presence.isPresent ? 'Sim' : 'Não'} 
                              color={presence.isPresent ? 'success' : 'default'} 
                              size="small"
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Chip 
                              label={presence.actualGuests} 
                              size="small" 
                              color={presence.actualGuests > 0 ? 'secondary' : 'default'}
                            />
                          </TableCell>
                          <TableCell>
                            {presence.registeredAt ? formatDateTime(presence.registeredAt) : 'Não registrado'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </Container>
  );
};

export default PresenceReport;