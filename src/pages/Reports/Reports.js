import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Container,
  CircularProgress
} from '@mui/material';
import GetAppIcon from '@mui/icons-material/GetApp';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer
} from 'recharts';
import { supporterService, filterSupportersByPermissions } from '../../services/supporterService';
import { agendaService, agendaEventEmitter, AGENDA_EVENTS } from '../../services/agendaService';
import { useAuthStore } from '../../stores/authStore';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

function Reports() {
  const { user } = useAuthStore();
  const [supporters, setSupporters] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  // Escutar eventos da agenda para atualização automática
  useEffect(() => {
    const handleAgendaChange = (event) => {
      console.log('Reports: Evento da agenda detectado:', event.type, event.detail);
      // Recarregar dados dos relatórios quando houver mudanças na agenda
      loadData();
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

  const loadData = async () => {
    try {
      setLoading(true);
      const supportersResponse = await supporterService.getSupporters();
      const eventsData = await agendaService.getEvents();
      
      // supporterService.getSupporters() retorna um objeto com propriedade 'data'
      const supportersData = supportersResponse.data || supportersResponse;
      
      // Aplicar filtro de permissões hierárquicas
      const filteredSupporters = filterSupportersByPermissions(
        supportersData, 
        user?.hierarchicalRole || user?.role, 
        user?.id
      );
      
      console.log('Dados carregados:', { 
        supporters: filteredSupporters.length, 
        events: eventsData.length 
      });
      
      setSupporters(filteredSupporters);
      setEvents(eventsData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  // Relatório de apoiadores por cidade
  const getSupportersByCity = () => {
    console.log('Calculando apoiadores por cidade. Total de apoiadores:', supporters.length);
    
    if (!supporters || supporters.length === 0) {
      return [];
    }
    
    const cityCount = {};
    supporters.forEach(supporter => {
      const city = supporter.city || 'Não informado';
      cityCount[city] = (cityCount[city] || 0) + 1;
    });
    
    console.log('Contagem por cidade:', cityCount);
    
    return Object.entries(cityCount).map(([city, count]) => ({
      name: city,
      value: count,
      percentage: ((count / supporters.length) * 100).toFixed(1)
    }));
  };

  // Relatório de apoiadores por gênero
  const getSupportersByGender = () => {
    console.log('Calculando apoiadores por gênero. Total de apoiadores:', supporters.length);
    
    if (!supporters || supporters.length === 0) {
      return [];
    }
    
    const genderCount = {};
    supporters.forEach(supporter => {
      const gender = supporter.gender || 'Não informado';
      genderCount[gender] = (genderCount[gender] || 0) + 1;
    });
    
    console.log('Contagem por gênero:', genderCount);
    
    return Object.entries(genderCount).map(([gender, count]) => ({
      name: gender,
      value: count,
      percentage: ((count / supporters.length) * 100).toFixed(1)
    }));
  };

  // Relatório de apoiadores por profissão
  const getSupportersByProfession = () => {
    console.log('Calculando apoiadores por profissão. Total de apoiadores:', supporters.length);
    
    if (!supporters || supporters.length === 0) {
      return [];
    }
    
    const professionCount = {};
    supporters.forEach(supporter => {
      const profession = supporter.profession || 'Não informado';
      professionCount[profession] = (professionCount[profession] || 0) + 1;
    });
    
    console.log('Contagem por profissão:', professionCount);
    
    return Object.entries(professionCount).map(([profession, count]) => ({
      name: profession,
      value: count,
      percentage: ((count / supporters.length) * 100).toFixed(1)
    }));
  };

  // Relatório de eventos por status
  const getEventsByStatus = () => {
    console.log('Calculando eventos por status. Total de eventos:', events.length);
    
    if (!events || events.length === 0) {
      return [];
    }
    
    const statusCount = {};
    events.forEach(event => {
      const status = event.status || 'Não informado';
      statusCount[status] = (statusCount[status] || 0) + 1;
    });
    
    console.log('Contagem por status:', statusCount);
    
    return Object.entries(statusCount).map(([status, count]) => ({
      name: status,
      value: count,
      percentage: events.length > 0 ? ((count / events.length) * 100).toFixed(1) : 0
    }));
  };

  const exportToCSV = () => {
    const allData = {
      supporters: supporters,
      events: events,
      cityData: getSupportersByCity(),
      genderData: getSupportersByGender(),
      professionData: getSupportersByProfession(),
      eventStatusData: getEventsByStatus()
    };
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Relatório Geral de Dados\n"
      + `Total de Apoiadores: ${supporters.length}\n`
      + `Total de Eventos: ${events.length}\n`
      + `Eventos Confirmados: ${events.filter(e => e.status === 'confirmed').length}\n`;
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "relatorio_geral.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Relatórios Gerenciais
      </Typography>

      {loading ? (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Estatísticas Gerais */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total de Apoiadores
                  </Typography>
                  <Typography variant="h4">
                    {supporters.length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total de Eventos
                  </Typography>
                  <Typography variant="h4">
                    {events.length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Eventos Confirmados
                  </Typography>
                  <Typography variant="h4">
                    {events.filter(e => e.status === 'confirmed').length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Taxa de Confirmação
                  </Typography>
                  <Typography variant="h4">
                    {events.length > 0 ? 
                      ((events.filter(e => e.status === 'confirmed').length / events.length) * 100).toFixed(1) + '%' 
                      : '0%'
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Seção de Relatórios de Apoiadores */}
          <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
            📊 Relatórios de Apoiadores
          </Typography>

          <Grid container spacing={3} sx={{ mb: 4 }}>
            {/* Apoiadores por Cidade */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Apoiadores por Cidade
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={getSupportersByCity()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Apoiadores por Gênero */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Apoiadores por Gênero
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={getSupportersByGender()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percentage }) => `${name}: ${percentage}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {getSupportersByGender().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Apoiadores por Profissão */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Apoiadores por Profissão
                  </Typography>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={getSupportersByProfession()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#82ca9d" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Seção de Relatórios de Eventos */}
          <Typography variant="h5" gutterBottom sx={{ mt: 4, mb: 2 }}>
            📅 Relatórios de Eventos
          </Typography>

          <Grid container spacing={3} sx={{ mb: 4 }}>
            {/* Eventos por Status */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Eventos por Status
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={getEventsByStatus()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percentage }) => `${name}: ${percentage}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {getEventsByStatus().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Botão de Exportação */}
          <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
            <Button
              variant="contained"
              startIcon={<GetAppIcon />}
              onClick={exportToCSV}
              size="large"
            >
              Exportar Dados para CSV
            </Button>
          </Box>
        </>
      )}
    </Container>
  );
}

export default Reports;