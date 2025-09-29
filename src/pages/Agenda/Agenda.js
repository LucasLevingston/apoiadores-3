import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Grid,
  Chip,
  CircularProgress,
  Snackbar,
  Alert,
  LinearProgress
} from '@mui/material';
import { DatePicker, TimePicker } from '@mui/x-date-pickers';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Send as SendIcon,
  Visibility as VisibilityIcon,
  GetApp as GetAppIcon,
  FilterList as FilterIcon,
  Group as GroupIcon,
  Event as EventIcon,
  Person as PersonIcon,
  Assignment as AssignmentIcon,
  LocationOn as LocationIcon,
  Map as MapIcon,
  FileCopy as FileCopyIcon,
  History as HistoryIcon,
  CheckCircle as CheckCircleIcon,
  PictureAsPdf as PdfIcon
} from '@mui/icons-material';
import { CardActions, Fab, FormGroup } from '@mui/material';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuthStore } from '../../stores/authStore';
import agendaService from '../../services/agendaService';
import EventHistory from '../../components/EventHistory';
import ArrivalConfirmation from '../../components/ArrivalConfirmation';
import jsPDF from 'jspdf';
import QRCode from 'qrcode';

const EVENT_STATUS = {
  AGENDADA: 'agendada',
  CONFIRMADA: 'confirmada',
  REALIZADA: 'realizada',
  CANCELADA: 'cancelada'
};

const EVENT_TYPES = {
  REUNIAO: 'reuniao',
  EVENTO: 'evento',
  VISITA_LOCAL: 'visita_local',
  VISITA_EQUIPE: 'visita_equipe',
  CAPACITACAO: 'capacitacao',
  PANFLETAGEM: 'panfletagem'
};

function Agenda({ filteredEvents = [], allSupporters = [] }) {
  const { user, isAuthenticated } = useAuthStore();
  
  // Estados básicos
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, severity: 'info', message: '' });
  
  // Estados dos diálogos
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [participationDialogOpen, setParticipationDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [eventHistoryOpen, setEventHistoryOpen] = useState(false);
  const [arrivalConfirmationOpen, setArrivalConfirmationOpen] = useState(false);
  const [selectedEventForHistory, setSelectedEventForHistory] = useState(null);
  const [selectedEventForArrival, setSelectedEventForArrival] = useState(null);
  
  // Estados dos formulários
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    endTime: '',
    type: '',
    eventType: 'convite', // convite ou convocacao
    targetAudience: {
      todos: false,
      principal: false,
      coordenadores: false,
      lideres: false,
      minhaRede: false
    },
    location: {
      cep: '',
      street: '',
      neighborhood: '',
      city: '',
      state: '',
      address: '',
      reference: ''
    },
    responsible: {
      name: '',
      phone: ''
    },
    maxParticipants: '',
    notes: ''
  });

  const [participationForm, setParticipationForm] = useState({
    confirmMyParticipation: false,
    confirmGuestsParticipation: false,
    numberOfGuests: 0,
    cancelationType: 'all'
  });

  const [selectedEventForParticipation, setSelectedEventForParticipation] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [viewMode, setViewMode] = useState('list');

  // Estados dos filtros
  const [filters, setFilters] = useState({
    creator: '',
    status: '',
    startDate: '',
    endDate: '',
    neighborhood: '',
    city: '',
    state: '',
    myParticipation: false
  });
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);

  // Função para resetar formulário de evento
  const resetEventForm = () => {
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      endTime: '',
      type: '',
      eventType: 'convite',
      targetAudience: {
        todos: false,
        principal: false,
        coordenadores: false,
        lideres: false,
        minhaRede: false
      },
      location: {
        cep: '',
        street: '',
        neighborhood: '',
        city: '',
        state: '',
        address: '',
        reference: ''
      },
      responsible: {
        name: user?.name || '',
        phone: user?.phone || ''
      },
      maxParticipants: '',
      notes: ''
    });
  };

  // Função para criar evento
  const handleCreateEvent = async () => {
    try {
      if (!eventForm.title || !eventForm.date || !eventForm.time) {
        showSnackbar('Preencha os campos obrigatórios', 'error');
        return;
      }

      // Verificar se pelo menos um público-alvo foi selecionado
      const hasTargetAudience = Object.values(eventForm.targetAudience).some(value => value);
      if (!hasTargetAudience) {
        showSnackbar('Selecione pelo menos um público de destino', 'error');
        return;
      }

      const eventData = {
        ...eventForm,
        responsible: {
          id: user?.id,
          name: eventForm.responsible.name || user?.name,
          phone: eventForm.responsible.phone || user?.phone,
          role: user?.role
        },
        participants: [],
        createdBy: user?.id,
        status: 'agendado'
      };

      await agendaService.createEvent(eventData);
      showSnackbar('Evento criado com sucesso!', 'success');
      setEventDialogOpen(false);
      resetEventForm();
      await loadEvents();
    } catch (error) {
      console.error('Erro ao criar evento:', error);
      showSnackbar('Erro ao criar evento', 'error');
    }
  };

  // Função para buscar endereço por CEP
  const handleCepChange = async (cep) => {
    setEventForm({ ...eventForm, location: { ...eventForm.location, cep } });
    
    if (cep.length === 8) {
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await response.json();
        
        if (!data.erro) {
          setEventForm({
            ...eventForm,
            location: {
              ...eventForm.location,
              cep,
              street: data.logradouro,
              neighborhood: data.bairro,
              city: data.localidade,
              state: data.uf
            }
          });
        }
      } catch (error) {
        console.error('Erro ao buscar CEP:', error);
      }
    }
  };

  // Função para verificar se usuário pode criar convocação
  const canCreateConvocacao = () => {
    return user?.role === 'principal' || user?.role === 'coordenador_geral' || user?.role === 'coordenador_regional';
  };

  // Função para verificar se usuário pode modificar status
  const canModifyStatus = (event) => {
    return user?.role === 'principal' || 
           user?.role === 'coordenador_geral' || 
           user?.role === 'coordenador_regional' ||
           event.createdBy === user?.id;
  };

  // Função para obter opções de público-alvo baseado no perfil
  const getTargetAudienceOptions = () => {
    const isLeaderOrSupporter = user?.role === 'lider' || user?.role === 'apoiador';
    
    if (isLeaderOrSupporter) {
      return [
        { key: 'todos', label: 'Todos os Apoiadores' },
        { key: 'principal', label: 'Principal' },
        { key: 'coordenadores', label: 'Coordenadores' },
        { key: 'minhaRede', label: 'Minha rede' }
      ];
    } else {
      return [
        { key: 'todos', label: 'Todos os Apoiadores' },
        { key: 'principal', label: 'Principal' },
        { key: 'coordenadores', label: 'Coordenadores' },
        { key: 'lideres', label: 'Líderes' }
      ];
    }
  };

  // Função para abrir Google Maps
  const openGoogleMaps = (address) => {
    const encodedAddress = encodeURIComponent(address);
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
  };

  // Função para copiar localização
  const copyLocation = (address) => {
    navigator.clipboard.writeText(address);
    showSnackbar('Localização copiada!', 'success');
  };

  // Função para modificar status do evento
  const handleStatusChange = async (eventId, newStatus) => {
    try {
      // Atualizar o estado local imediatamente para feedback visual instantâneo
      setEvents(prevEvents => 
        prevEvents.map(event => 
          event.id === eventId 
            ? { ...event, status: newStatus }
            : event
        )
      );

      // Atualizar no servidor
      await agendaService.updateEvent(eventId, { status: newStatus });
      showSnackbar('Status do evento atualizado!', 'success');
      
      // Recarregar eventos para garantir sincronização com o servidor
      await loadEvents();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      showSnackbar('Erro ao atualizar status', 'error');
      
      // Em caso de erro, recarregar eventos para reverter mudanças locais
      await loadEvents();
    }
  };

  // Função para obter endereço completo
  const getFullAddress = (location) => {
    const parts = [
      location.street,
      location.number,
      location.neighborhood,
      location.city,
      location.state
    ].filter(Boolean);
    return parts.join(', ');
  };

  // Função para contar participantes confirmados
  const getConfirmedParticipants = (event) => {
    return event.participants?.filter(p => p.confirmed).reduce((total, p) => total + (p.totalPeople || 1), 0) || 0;
  };

  // Estados de seleção
  const [selectedEventForInvite, setSelectedEventForInvite] = useState(null);

  // Função para mostrar snackbar
  const showSnackbar = (message, severity = 'info') => {
    setSnackbar({ open: true, message, severity });
  };

  // Função para filtrar eventos
  const getFilteredEvents = () => {
    return events.filter(event => {
      // Filtro por criador
      if (filters.creator && !event.responsible?.name?.toLowerCase().includes(filters.creator.toLowerCase())) {
        return false;
      }

      // Filtro por status
      if (filters.status && event.status !== filters.status) {
        return false;
      }

      // Filtro por data de início
      if (filters.startDate) {
        const eventDate = new Date(event.date);
        const startDate = new Date(filters.startDate);
        if (eventDate < startDate) {
          return false;
        }
      }

      // Filtro por data de fim
      if (filters.endDate) {
        const eventDate = new Date(event.date);
        const endDate = new Date(filters.endDate);
        if (eventDate > endDate) {
          return false;
        }
      }

      // Filtro por bairro
      if (filters.neighborhood && !event.location?.neighborhood?.toLowerCase().includes(filters.neighborhood.toLowerCase())) {
        return false;
      }

      // Filtro por cidade
      if (filters.city && !event.location?.city?.toLowerCase().includes(filters.city.toLowerCase())) {
        return false;
      }

      // Filtro por estado
      if (filters.state && !event.location?.state?.toLowerCase().includes(filters.state.toLowerCase())) {
        return false;
      }

      // Filtro por participação do usuário ativo
      if (filters.myParticipation) {
        const userParticipation = event.participants?.find(p => p.userId === user?.id);
        if (!userParticipation || !userParticipation.confirmed) {
          return false;
        }
      }

      return true;
    });
  };

  // Função para gerar PDF com lista de participantes
  const generateParticipantsPDF = async (event) => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;
      const margin = 20;
      let yPosition = 30;

      // Título do documento
      doc.setFontSize(18);
      doc.setFont(undefined, 'bold');
      doc.text('LISTA DE PARTICIPANTES', pageWidth / 2, yPosition, { align: 'center' });
      
      yPosition += 10;
      doc.setFontSize(14);
      doc.text(`Evento: ${event.title}`, pageWidth / 2, yPosition, { align: 'center' });
      
      yPosition += 8;
      doc.setFontSize(12);
      const eventDate = new Date(event.date);
      doc.text(`Data: ${format(eventDate, 'dd/MM/yyyy HH:mm', { locale: ptBR })}`, pageWidth / 2, yPosition, { align: 'center' });
      
      if (event.location) {
        yPosition += 6;
        const locationText = typeof event.location === 'string' ? event.location : event.location.address || 'Local não informado';
        doc.text(`Local: ${locationText}`, pageWidth / 2, yPosition, { align: 'center' });
      }

      // Gerar QR Code para confirmação de presença
      yPosition += 15;
      const eventDateFormatted = format(eventDate, 'yyyy-MM-dd');
      const eventLocationText = typeof event.location === 'string' ? event.location : (event.location?.address || 'Local não informado');
      const eventLocation = encodeURIComponent(eventLocationText);
      const qrCodeData = `${window.location.origin}/confirmar-presenca/${event.id}?date=${eventDateFormatted}&location=${eventLocation}`;
      const qrCodeDataURL = await QRCode.toDataURL(qrCodeData, { width: 100 });
      
      doc.addImage(qrCodeDataURL, 'PNG', pageWidth / 2 - 25, yPosition, 50, 50);
      yPosition += 55;
      
      doc.setFontSize(10);
      doc.text('Escaneie o QR Code para confirmar presença', pageWidth / 2, yPosition, { align: 'center' });
      
      yPosition += 20;

      // Cabeçalho da tabela
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Nome', margin, yPosition);
    doc.text('CPF', margin + 60, yPosition);
    doc.text('Convidados', margin + 95, yPosition);
    doc.text('Presença', margin + 125, yPosition);
      
      yPosition += 5;
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;

      // Lista de participantes confirmados
      const confirmedParticipants = event.participants?.filter(p => p.confirmed) || [];
      
      doc.setFont(undefined, 'normal');
      doc.setFontSize(10);

      confirmedParticipants.forEach((participant, index) => {
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 30;
        }

        // Nome do participante
        doc.text(participant.name || `Participante ${participant.userId}`, margin, yPosition);
        
        // CPF (simulado - em uma aplicação real, buscar do banco de dados)
        const cpf = `***.***.***-${String(participant.userId).padStart(2, '0')}`;
        doc.text(cpf, margin + 60, yPosition);
        
        // Número de convidados
        doc.text(String(participant.companions || 0), margin + 95, yPosition);
        
        // Campo para assinatura de presença
        doc.text('_________________', margin + 125, yPosition);
        
        yPosition += 8;

        // Adicionar acompanhantes se houver
        if (participant.companions > 0) {
          for (let i = 1; i <= participant.companions; i++) {
            if (yPosition > 270) {
              doc.addPage();
              yPosition = 30;
            }
            
            doc.text(`  Convidado ${i}`, margin, yPosition);
            doc.text('Não informado', margin + 60, yPosition);
            doc.text('-', margin + 95, yPosition);
            doc.text('_________________', margin + 125, yPosition);
            yPosition += 8;
          }
        }
      });

      // Rodapé
      const totalParticipants = getConfirmedParticipants(event);
      yPosition += 10;
      doc.setFont(undefined, 'bold');
      doc.text(`Total de Participantes: ${totalParticipants}`, margin, yPosition);
      
      yPosition += 10;
      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text(`Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, margin, yPosition);

      // Salvar o PDF
      const fileName = `lista_participantes_${event.title.replace(/[^a-zA-Z0-9]/g, '_')}_${format(new Date(), 'ddMMyyyy')}.pdf`;
      doc.save(fileName);
      
      showSnackbar('PDF gerado com sucesso!', 'success');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      showSnackbar('Erro ao gerar PDF', 'error');
    }
  };

  // Função para fechar snackbar
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Função para carregar eventos
  const loadEvents = async () => {
    try {
      setLoading(true);
      const events = await agendaService.getEvents();
      setEvents(events || []);
    } catch (error) {
      console.error('Erro ao carregar eventos:', error);
      showSnackbar('Erro ao carregar eventos', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Carregar eventos ao montar o componente
  useEffect(() => {
    loadEvents();
  }, []);

  // Função para abrir diálogo de participação
  const openParticipationDialog = (event) => {
    setSelectedEventForParticipation(event);
    setParticipationDialogOpen(true);
  };

  // Função para abrir diálogo de histórico
  const openEventHistoryDialog = (event) => {
    setSelectedEventForHistory(event);
    setEventHistoryOpen(true);
  };

  // Função para abrir diálogo de confirmação de chegada
  const openArrivalConfirmationDialog = (event) => {
    setSelectedEventForArrival(event);
    setArrivalConfirmationOpen(true);
  };

  // Função para verificar se pode confirmar chegada
  const canConfirmArrival = (event) => {
    if (!user?.id || !event) return false;
    
    const participation = getUserParticipation(event);
    if (!participation || !participation.confirmed) return false;
    
    // Verificar se o evento está confirmado ou agendado
    if (event.status !== 'confirmada' && event.status !== 'agendada') return false;
    
    // Verificar se é o dia do evento (permitir confirmação no dia)
    const eventDate = new Date(event.date);
    const today = new Date();
    const isEventDay = eventDate.toDateString() === today.toDateString();
    
    return isEventDay;
  };

  // Função para obter participação do usuário
  const getUserParticipation = (event) => {
    if (!event || !event.participants || !user?.id) return null;
    return event.participants.find(p => p.userId === user.id);
  };

  // Função para obter o label do status
  const getStatusLabel = (status) => {
    const statusLabels = {
      'agendada': 'Agendada',
      'confirmada': 'Confirmada',
      'realizada': 'Realizada',
      'cancelada': 'Cancelada'
    };
    return statusLabels[status] || status;
  };

  // Função para obter a cor do status
  const getStatusColor = (status) => {
    const statusColors = {
      'agendada': 'primary',
      'confirmada': 'success',
      'realizada': 'success',
      'cancelada': 'error'
    };
    return statusColors[status] || 'primary';
  };

  // Função para verificar se pode participar do evento
  const canParticipate = (event) => {
    return event.status !== 'realizada' && event.status !== 'cancelada';
  };

  // Função para calcular o total de participantes (usuário principal + convidados)
  const getTotalParticipants = (event) => {
    if (!event.participants || event.participants.length === 0) {
      return 0;
    }
    
    return event.participants.reduce((total, participant) => {
      if (participant.confirmed) {
        // Cada participante confirmado conta como 1 (ele mesmo) + seus convidados
        return total + 1 + (participant.companions || 0);
      }
      return total;
    }, 0);
  };

  // Função para confirmar participação do usuário
  const handleUserParticipationConfirmation = async () => {
    try {
      if (!selectedEventForParticipation || !user?.id) {
        showSnackbar('Erro: Dados inválidos.', 'error');
        return;
      }

      const userParticipation = getUserParticipation(selectedEventForParticipation);
      const isCurrentlyConfirmed = userParticipation?.confirmed;

      if (!isCurrentlyConfirmed) {
        // CONFIRMAÇÃO DE PARTICIPAÇÃO
        const willUserAttend = participationForm.confirmMyParticipation;
        const numberOfGuests = participationForm.confirmGuestsParticipation ? participationForm.numberOfGuests : 0;

        await agendaService.confirmParticipation(
          selectedEventForParticipation.id,
          user.id,
          willUserAttend,
          numberOfGuests,
          'normal'
        );

        // Criar mensagem de confirmação
        let confirmationMessage = '';
        
        if (willUserAttend && numberOfGuests > 0) {
          confirmationMessage = `Participação confirmada! Você confirmou sua participação e levará ${numberOfGuests} convidado${numberOfGuests > 1 ? 's' : ''}. Total de pessoas: ${1 + numberOfGuests}.`;
        } else if (willUserAttend && numberOfGuests === 0) {
          confirmationMessage = 'Participação confirmada! Você confirmou sua participação. Total de pessoas: 1.';
        } else if (!willUserAttend && numberOfGuests > 0) {
          confirmationMessage = `Participação confirmada! Você não participará, mas enviará ${numberOfGuests} convidado${numberOfGuests > 1 ? 's' : ''}. Total de pessoas: ${numberOfGuests}.`;
        } else {
          confirmationMessage = 'Participação cancelada.';
        }
        
        showSnackbar(confirmationMessage, 'success');
      } else {
        // CANCELAMENTO DE PARTICIPAÇÃO
        const currentCompanions = userParticipation.companions || 0;
        let confirmationMessage = '';

        switch (participationForm.cancelationType) {
          case 'user_only':
            // Cancela apenas o usuário, mantém os convidados
            await agendaService.confirmParticipation(
              selectedEventForParticipation.id,
              user.id,
              false,
              0,
              'user_only'
            );
            confirmationMessage = currentCompanions > 0 
              ? `Sua participação foi cancelada. Seus ${currentCompanions} convidado${currentCompanions > 1 ? 's' : ''} permanece${currentCompanions > 1 ? 'm' : ''} confirmado${currentCompanions > 1 ? 's' : ''}.`
              : 'Sua participação foi cancelada.';
            break;

          case 'some_guests':
            // Cancela alguns convidados específicos
            const guestsToCancelCount = participationForm.numberOfGuests || 0;
            const remainingGuests = Math.max(0, currentCompanions - guestsToCancelCount);
            
            await agendaService.confirmParticipation(
              selectedEventForParticipation.id,
              user.id,
              true,
              remainingGuests,
              'normal'
            );
            confirmationMessage = `${guestsToCancelCount} convidado${guestsToCancelCount > 1 ? 's' : ''} cancelado${guestsToCancelCount > 1 ? 's' : ''}. Você agora levará ${remainingGuests} convidado${remainingGuests !== 1 ? 's' : ''}.`;
            break;

          case 'all':
          default:
            // Cancela tudo (usuário + todos os convidados)
            await agendaService.confirmParticipation(
              selectedEventForParticipation.id,
              user.id,
              false,
              0,
              'all'
            );
            confirmationMessage = 'Participação cancelada completamente (você + todos os convidados).';
            break;
        }
        
        showSnackbar(confirmationMessage, 'success');
      }

      // Recarregar eventos e fechar diálogo
      await loadEvents();
      setParticipationDialogOpen(false);
      setParticipationForm({
        confirmMyParticipation: false,
        confirmGuestsParticipation: false,
        numberOfGuests: 0,
        supportersToCancel: 0,
        cancelationType: 'user_only',
        newCompanionsCount: undefined
      });

    } catch (error) {
      console.error('Erro ao processar participação:', error);
      showSnackbar('Erro ao processar participação', 'error');
    }
  };

  // Função para reduzir acompanhantes
  const handleReduceCompanions = async () => {
    try {
      if (!selectedEventForParticipation || !user?.id) {
        showSnackbar('Erro: Dados inválidos.', 'error');
        return;
      }

      const userParticipation = getUserParticipation(selectedEventForParticipation);
      if (!userParticipation || !userParticipation.confirmed) {
        showSnackbar('Erro: Você não está confirmado neste evento.', 'error');
        return;
      }

      const newCompanionsCount = participationForm.newCompanionsCount;
      const currentCompanions = userParticipation.companions || 0;

      if (newCompanionsCount === undefined || newCompanionsCount >= currentCompanions) {
        showSnackbar('Erro: Nova quantidade deve ser menor que a atual.', 'error');
        return;
      }

      await agendaService.confirmParticipation(
        selectedEventForParticipation.id,
        user.id,
        true,
        newCompanionsCount,
        'normal'
      );

      const difference = currentCompanions - newCompanionsCount;
      showSnackbar(
        `Quantidade de apoiadores reduzida! Você removeu ${difference} apoiador(es). Agora você levará ${newCompanionsCount} apoiador(es).`,
        'success'
      );

      await loadEvents();
      setParticipationDialogOpen(false);
      setParticipationForm({
        confirmMyParticipation: false,
        confirmGuestsParticipation: false,
        numberOfGuests: 0,
        supportersToCancel: 0,
        cancelationType: 'user_only',
        newCompanionsCount: undefined
      });

    } catch (error) {
      console.error('Erro ao reduzir acompanhantes:', error);
      showSnackbar('Erro ao reduzir acompanhantes', 'error');
    }
  };

  // Renderizar lista de eventos
  const renderEventsList = () => {
    if (loading) {
      return (
        <Box display="flex" justifyContent="center" p={3}>
          <CircularProgress />
        </Box>
      );
    }

    const filteredEvents = getFilteredEvents();

    if (filteredEvents.length === 0) {
      return (
        <Box textAlign="center" p={3}>
          <Typography variant="h6" color="textSecondary">
            Nenhum evento encontrado
          </Typography>
        </Box>
      );
    }

    return (
      <Grid container spacing={3}>
        {filteredEvents.map((event) => (
          <Grid item xs={12} md={6} lg={4} key={event.id}>
            <Card elevation={3}>
              <CardContent>
                {/* Numeração Sequencial, Título e Status */}
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Box sx={{ flexGrow: 1 }}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Chip
                        label={`#${event.sequentialNumber || event.id}`}
                        variant="outlined"
                        size="small"
                        sx={{ 
                          fontSize: '0.75rem',
                          height: '24px',
                          backgroundColor: 'primary.main',
                          color: 'white',
                          fontWeight: 'bold'
                        }}
                      />
                      <Typography variant="h6" component="h3">
                        {event.title}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={getStatusLabel(event.status)}
                    color={getStatusColor(event.status)}
                    size="small"
                  />
                </Box>

                {/* Tipo de Evento */}
                {event.eventType && (
                  <Box display="flex" alignItems="center" mb={1}>
                    <AssignmentIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      {event.eventType === 'convocacao' ? 'Convocação (obrigatória)' : 'Convite (opcional)'}
                    </Typography>
                  </Box>
                )}

                {/* Descrição */}
                {event.description && (
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {event.description}
                  </Typography>
                )}

                {/* Criador */}
                <Box display="flex" alignItems="center" mb={1}>
                  <PersonIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2" color="text.secondary">
                    Criado por: {event.responsible?.name || 'N/A'}
                  </Typography>
                </Box>

                {/* Data e Horário */}
                <Box display="flex" alignItems="center" mb={1}>
                  <EventIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2" color="text.secondary">
                    {format(parseISO(event.date), 'dd/MM/yyyy', { locale: ptBR })} às {event.time}
                    {event.endTime && ` - ${event.endTime}`}
                  </Typography>
                </Box>

                {/* Localização */}
                {event.location && (
                  <Box mb={2}>
                    <Box display="flex" alignItems="center" mb={1}>
                      <LocationIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        {getFullAddress(event.location)}
                      </Typography>
                    </Box>
                    
                    {/* Botões do Google Maps */}
                    {getFullAddress(event.location) && (
                      <Box display="flex" gap={1} ml={3}>
                        <Button
                          size="small"
                          startIcon={<MapIcon />}
                          onClick={() => openGoogleMaps(getFullAddress(event.location))}
                          sx={{ fontSize: '0.75rem' }}
                        >
                          Navegar
                        </Button>
                        <Button
                          size="small"
                          startIcon={<FileCopyIcon />}
                          onClick={() => copyLocation(getFullAddress(event.location))}
                          sx={{ fontSize: '0.75rem' }}
                        >
                          Copiar
                        </Button>
                      </Box>
                    )}
                  </Box>
                )}

                {/* Contadores de Participantes */}
                <Box mb={2}>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                    <Box display="flex" alignItems="center">
                      <GroupIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        Participantes: {getConfirmedParticipants(event)}
                        {event.maxParticipants && ` / ${event.maxParticipants}`} confirmados
                      </Typography>
                    </Box>
                    
                    {/* Botão para gerar PDF da lista de participantes */}
                    {getConfirmedParticipants(event) > 0 && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<PdfIcon />}
                        onClick={() => generateParticipantsPDF(event)}
                        sx={{ 
                          minWidth: 'auto',
                          fontSize: '0.75rem',
                          px: 1,
                          py: 0.5
                        }}
                      >
                        Lista PDF
                      </Button>
                    )}
                  </Box>
                  
                  {event.maxParticipants && (
                    <LinearProgress
                      variant="determinate"
                      value={(getConfirmedParticipants(event) / event.maxParticipants) * 100}
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  )}
                </Box>

                {/* Confirmação do usuário atual */}
                {getUserParticipation(event) && getUserParticipation(event).confirmed && (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    ✅ Você confirmou sua participação
                    {getUserParticipation(event).companions > 0 && 
                      ` + ${getUserParticipation(event).companions} convidados`
                    }
                  </Alert>
                )}
              </CardContent>

              <CardActions>
                {/* Botão de Modificar Status - apenas para usuários autorizados */}
                {canModifyStatus(event) && (
                  <FormControl size="small" sx={{ minWidth: 120, mr: 1 }}>
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={event.status}
                      onChange={(e) => handleStatusChange(event.id, e.target.value)}
                      label="Status"
                    >
                      <MenuItem value="agendado">Agendado</MenuItem>
                      <MenuItem value="confirmado">Confirmado</MenuItem>
                      <MenuItem value="cancelado">Cancelado</MenuItem>
                      <MenuItem value="realizado">Realizado</MenuItem>
                    </Select>
                  </FormControl>
                )}

                {/* Botões de Participação */}
                {canParticipate(event) && (
                  <>
                    {!getUserParticipation(event) || !getUserParticipation(event).confirmed ? (
                      <Button
                        variant="contained"
                        color="primary"
                        size="small"
                        onClick={() => openParticipationDialog(event)}
                        startIcon={<GroupIcon />}
                      >
                        Confirmar Participação
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        color="secondary"
                        size="small"
                        onClick={() => openParticipationDialog(event)}
                        startIcon={<GroupIcon />}
                      >
                        Cancelar Participação
                      </Button>
                    )}
                  </>
                )}

                {/* Botão de Histórico */}
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => openEventHistoryDialog(event)}
                  startIcon={<HistoryIcon />}
                  sx={{ mr: 1 }}
                >
                  Histórico
                </Button>

                {/* Botão de Confirmação de Chegada */}
                {canConfirmArrival(event) && (
                  <Button
                    variant="contained"
                    color="success"
                    size="small"
                    onClick={() => openArrivalConfirmationDialog(event)}
                    startIcon={<CheckCircleIcon />}
                  >
                    Confirmar Chegada
                  </Button>
                )}
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ptBR}>
      <Box p={3}>
        {/* Cabeçalho com título e filtros */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4">
            Agenda de Eventos
          </Typography>
          <Button
            variant="outlined"
            startIcon={<FilterIcon />}
            onClick={() => setFilterDialogOpen(true)}
          >
            Filtros
          </Button>
        </Box>
        
        {/* Lista de eventos */}
        {renderEventsList()}

        {/* FAB para adicionar evento */}
        <Fab
          color="primary"
          aria-label="add"
          sx={{ position: 'fixed', bottom: 16, right: 16 }}
          onClick={() => {
            resetEventForm();
            setEventDialogOpen(true);
          }}
        >
          <AddIcon />
        </Fab>

        {/* Dialog para criar evento */}
        <Dialog
          open={eventDialogOpen}
          onClose={() => setEventDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            Novo Evento
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              {/* Título */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Título *"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                />
              </Grid>
              
              {/* Descrição */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Descrição"
                  multiline
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                />
              </Grid>

              {/* Tipo de Evento (Convite/Convocação) - apenas para Principal e Coordenadores */}
              {canCreateConvocacao() && (
                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <InputLabel>Tipo de Evento</InputLabel>
                    <Select
                      value={eventForm.eventType}
                      onChange={(e) => setEventForm({ ...eventForm, eventType: e.target.value })}
                      label="Tipo de Evento"
                    >
                      <MenuItem value="convite">Convite - participação opcional</MenuItem>
                      <MenuItem value="convocacao">Convocação - participação obrigatória</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              )}

              {/* Público-alvo */}
              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom>
                  Público de Destino *
                </Typography>
                <FormGroup>
                  {getTargetAudienceOptions().map((option) => (
                    <FormControlLabel
                      key={option.key}
                      control={
                        <Checkbox
                          checked={eventForm.targetAudience[option.key]}
                          onChange={(e) => setEventForm({
                            ...eventForm,
                            targetAudience: {
                              ...eventForm.targetAudience,
                              [option.key]: e.target.checked
                            }
                          })}
                        />
                      }
                      label={option.label}
                    />
                  ))}
                </FormGroup>
              </Grid>

              {/* Data e Horários */}
              <Grid item xs={12} sm={4}>
                <DatePicker
                  label="Data *"
                  value={eventForm.date}
                  onChange={(newValue) => setEventForm({ ...eventForm, date: newValue })}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />
              </Grid>
              
              <Grid item xs={12} sm={4}>
                <TimePicker
                  label="Hora Início *"
                  value={eventForm.time}
                  onChange={(newValue) => setEventForm({ ...eventForm, time: newValue })}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />
              </Grid>
              
              <Grid item xs={12} sm={4}>
                <TimePicker
                  label="Hora Término"
                  value={eventForm.endTime}
                  onChange={(newValue) => setEventForm({ ...eventForm, endTime: newValue })}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />
              </Grid>

              {/* Tipo de Atividade */}
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Tipo de Atividade</InputLabel>
                  <Select
                    value={eventForm.type}
                    onChange={(e) => setEventForm({ ...eventForm, type: e.target.value })}
                    label="Tipo de Atividade"
                  >
                    <MenuItem value="reuniao">Reunião</MenuItem>
                    <MenuItem value="evento">Evento</MenuItem>
                    <MenuItem value="visita_local">Visita Local</MenuItem>
                    <MenuItem value="visita_equipe">Visita Equipe</MenuItem>
                    <MenuItem value="capacitacao">Capacitação</MenuItem>
                    <MenuItem value="panfletagem">Panfletagem</MenuItem>
                    <MenuItem value="outros">Outros</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Máximo de Participantes */}
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Total de Participantes Previsto"
                  type="number"
                  value={eventForm.maxParticipants}
                  onChange={(e) => setEventForm({ ...eventForm, maxParticipants: e.target.value })}
                  inputProps={{ min: 1 }}
                />
              </Grid>

              {/* Localização */}
              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom>
                  Localização
                </Typography>
              </Grid>

              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="CEP"
                  value={eventForm.location.cep}
                  onChange={(e) => handleCepChange(e.target.value.replace(/\D/g, ''))}
                  inputProps={{ maxLength: 8 }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Rua"
                  value={eventForm.location.street}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    location: { ...eventForm.location, street: e.target.value }
                  })}
                />
              </Grid>

              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="Número"
                  value={eventForm.location.number}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    location: { ...eventForm.location, number: e.target.value }
                  })}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Bairro"
                  value={eventForm.location.neighborhood}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    location: { ...eventForm.location, neighborhood: e.target.value }
                  })}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Cidade"
                  value={eventForm.location.city}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    location: { ...eventForm.location, city: e.target.value }
                  })}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="UF"
                  value={eventForm.location.state}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    location: { ...eventForm.location, state: e.target.value.toUpperCase() }
                  })}
                  inputProps={{ maxLength: 2 }}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Endereço Completo"
                  value={eventForm.location.address}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    location: { ...eventForm.location, address: e.target.value }
                  })}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Ponto de Referência"
                  value={eventForm.location.reference}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    location: { ...eventForm.location, reference: e.target.value }
                  })}
                />
              </Grid>

              {/* Responsável */}
              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom>
                  Responsável
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Nome do Responsável"
                  value={eventForm.responsible.name}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    responsible: { ...eventForm.responsible, name: e.target.value }
                  })}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Telefone do Responsável"
                  value={eventForm.responsible.phone}
                  onChange={(e) => setEventForm({
                    ...eventForm,
                    responsible: { ...eventForm.responsible, phone: e.target.value }
                  })}
                />
              </Grid>

              {/* Observações */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Observações"
                  multiline
                  rows={3}
                  value={eventForm.notes}
                  onChange={(e) => setEventForm({ ...eventForm, notes: e.target.value })}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEventDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleCreateEvent}
              variant="contained"
              color="primary"
            >
              Criar Evento
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar para notificações */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
            sx={{ width: '100%' }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>

        {/* Diálogo de Participação */}
        <Dialog
          open={participationDialogOpen}
          onClose={() => setParticipationDialogOpen(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            {selectedEventForParticipation && getUserParticipation(selectedEventForParticipation)?.confirmed
              ? 'Cancelar Participação'
              : 'Confirmar Participação'
            }
          </DialogTitle>
          <DialogContent>
            {selectedEventForParticipation && (
              <Box>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Chip
                    label={`#${selectedEventForParticipation.sequentialNumber || selectedEventForParticipation.id}`}
                    variant="outlined"
                    size="small"
                    sx={{ 
                      fontSize: '0.75rem',
                      height: '24px',
                      backgroundColor: 'primary.main',
                      color: 'white',
                      fontWeight: 'bold'
                    }}
                  />
                  <Typography variant="h6" gutterBottom>
                    {selectedEventForParticipation.title}
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  {selectedEventForParticipation.description}
                </Typography>
                
                {/* Se não está confirmado - mostrar opções de confirmação */}
                {!getUserParticipation(selectedEventForParticipation)?.confirmed ? (
                  <Box mt={3}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={participationForm.confirmMyParticipation}
                          onChange={(e) => setParticipationForm({
                            ...participationForm,
                            confirmMyParticipation: e.target.checked
                          })}
                        />
                      }
                      label="Confirmar minha participação"
                    />
                    
                    <Box mt={2}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={participationForm.confirmGuestsParticipation}
                            onChange={(e) => setParticipationForm({
                              ...participationForm,
                              confirmGuestsParticipation: e.target.checked
                            })}
                          />
                        }
                        label="Confirmar participação de"
                      />
                      {participationForm.confirmGuestsParticipation && (
                        <Box display="inline-flex" alignItems="center" ml={1}>
                          <TextField
                            type="number"
                            value={participationForm.numberOfGuests}
                            onChange={(e) => setParticipationForm({
                              ...participationForm,
                              numberOfGuests: parseInt(e.target.value) || 0
                            })}
                            inputProps={{ min: 0, style: { width: '60px', textAlign: 'center' } }}
                            size="small"
                            variant="outlined"
                          />
                          <Typography variant="body2" ml={1}>
                            Convidados
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Box>
                ) : (
                  /* Se já está confirmado - mostrar opções de cancelamento */
                  <Box mt={3}>
                    <Typography variant="subtitle1" gutterBottom>
                      Escolha o tipo de cancelamento:
                    </Typography>
                    
                    <FormControl component="fieldset">
                      <Box>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={participationForm.cancelationType === 'user_only'}
                              onChange={() => setParticipationForm({
                                ...participationForm,
                                cancelationType: 'user_only'
                              })}
                            />
                          }
                          label="Cancelar apenas minha participação (permanece os convidados)"
                        />
                      </Box>
                      
                      {getUserParticipation(selectedEventForParticipation)?.companions > 0 && (
                        <Box>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={participationForm.cancelationType === 'some_guests'}
                                onChange={() => setParticipationForm({
                                  ...participationForm,
                                  cancelationType: 'some_guests'
                                })}
                              />
                            }
                            label="Cancelar alguns convidados"
                          />
                          {participationForm.cancelationType === 'some_guests' && (
                            <Box display="inline-flex" alignItems="center" ml={1}>
                              <TextField
                                type="number"
                                value={participationForm.numberOfGuests}
                                onChange={(e) => setParticipationForm({
                                  ...participationForm,
                                  numberOfGuests: parseInt(e.target.value) || 0
                                })}
                                inputProps={{ 
                                  min: 0, 
                                  max: getUserParticipation(selectedEventForParticipation)?.companions,
                                  style: { width: '60px', textAlign: 'center' } 
                                }}
                                size="small"
                                variant="outlined"
                              />
                              <Typography variant="body2" ml={1}>
                                de {getUserParticipation(selectedEventForParticipation)?.companions} convidados
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      )}
                      
                      <Box>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={participationForm.cancelationType === 'all'}
                              onChange={() => setParticipationForm({
                                ...participationForm,
                                cancelationType: 'all'
                              })}
                            />
                          }
                          label="Cancelar tudo (eu + convidados)"
                        />
                      </Box>
                    </FormControl>
                  </Box>
                )}
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setParticipationDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleUserParticipationConfirmation}
              variant="contained"
              color="primary"
            >
              {selectedEventForParticipation && getUserParticipation(selectedEventForParticipation)?.confirmed
                ? 'Confirmar Cancelamento'
                : 'Confirmar Participação'
              }
            </Button>
          </DialogActions>
        </Dialog>

        {/* Diálogo de Histórico do Evento */}
        <EventHistory
          eventId={selectedEventForHistory?.id}
          event={selectedEventForHistory}
          open={eventHistoryOpen}
          onClose={() => {
            setEventHistoryOpen(false);
            setSelectedEventForHistory(null);
          }}
        />

        {/* Diálogo de Confirmação de Chegada */}
        <ArrivalConfirmation
          event={selectedEventForArrival}
          participant={selectedEventForArrival ? getUserParticipation(selectedEventForArrival) : null}
          open={arrivalConfirmationOpen}
          onClose={() => {
            setArrivalConfirmationOpen(false);
            setSelectedEventForArrival(null);
          }}
          onConfirmed={(data) => {
            setSnackbar({
              open: true,
              severity: 'success',
              message: `Chegada confirmada com sucesso! ${data.companions > 0 ? `Total: ${data.companions + 1} pessoas` : ''}`
            });
            setArrivalConfirmationOpen(false);
            setSelectedEventForArrival(null);
            loadEvents(); // Recarregar eventos para atualizar dados
          }}
        />

        {/* Diálogo de Filtros */}
        <Dialog
          open={filterDialogOpen}
          onClose={() => setFilterDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            Filtros da Agenda
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              {/* Criador do Evento */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Criador do Evento"
                  value={filters.creator}
                  onChange={(e) => setFilters({ ...filters, creator: e.target.value })}
                  placeholder="Digite o nome do criador"
                />
              </Grid>

              {/* Status do Evento */}
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Status do Evento</InputLabel>
                  <Select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    label="Status do Evento"
                  >
                    <MenuItem value="">Todos</MenuItem>
                    <MenuItem value="agendado">Agendado</MenuItem>
                    <MenuItem value="confirmado">Confirmado</MenuItem>
                    <MenuItem value="realizado">Realizado</MenuItem>
                    <MenuItem value="cancelado">Cancelado</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Data de Início */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Data de Início"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

              {/* Data de Fim */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Data de Fim"
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

              {/* Bairro */}
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Bairro"
                  value={filters.neighborhood}
                  onChange={(e) => setFilters({ ...filters, neighborhood: e.target.value })}
                  placeholder="Digite o bairro"
                />
              </Grid>

              {/* Cidade */}
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Cidade"
                  value={filters.city}
                  onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                  placeholder="Digite a cidade"
                />
              </Grid>

              {/* Estado (UF) */}
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Estado (UF)"
                  value={filters.state}
                  onChange={(e) => setFilters({ ...filters, state: e.target.value })}
                  placeholder="Ex: SP, RJ, MG"
                />
              </Grid>

              {/* Checkbox para eventos com participação do usuário */}
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={filters.myParticipation}
                      onChange={(e) => setFilters({ ...filters, myParticipation: e.target.checked })}
                    />
                  }
                  label="Mostrar apenas eventos onde confirmei participação"
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button 
              onClick={() => {
                setFilters({
                  creator: '',
                  status: '',
                  startDate: '',
                  endDate: '',
                  neighborhood: '',
                  city: '',
                  state: '',
                  myParticipation: false
                });
              }}
            >
              Limpar Filtros
            </Button>
            <Button onClick={() => setFilterDialogOpen(false)}>
              Fechar
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
}

export default Agenda;