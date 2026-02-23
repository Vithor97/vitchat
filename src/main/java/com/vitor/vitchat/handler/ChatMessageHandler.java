package com.vitor.vitchat.handler;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Component
public class ChatMessageHandler extends TextWebSocketHandler {

    private static final Logger logger = LoggerFactory.getLogger(ChatMessageHandler.class);
    private final List<WebSocketSession> sessions = new CopyOnWriteArrayList<>();
    // mapa de sessão → nome do usuário
    private final Map<WebSocketSession, String> userNames = new ConcurrentHashMap<>();
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.add(session);
        logger.info("➕ Conexão aberta — Session ID: {}", session.getId());
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage textMessage) throws Exception {
        JsonNode node = mapper.readTree(textMessage.getPayload());
        String type   = node.get("type").asText();
        String sender = node.get("sender").asText();

        switch (type) {
            case "JOIN":
                // armazena nome e notifica lista
                userNames.put(session, sender);
                logger.info("👤 {} entrou no chat", sender);
                broadcastUserList();
                break;

            case "CHAT":
                String content = node.get("content").asText();
                logger.info("📨 [{}] {}", sender, content);
                broadcast(textMessage.getPayload());
                break;

            case "TYPING":
                logger.info("⌨️ {} está digitando...", sender);
                // envia só para os outros
                for (WebSocketSession ws : sessions) {
                    if (!ws.equals(session) && ws.isOpen()) {
                        ws.sendMessage(textMessage);
                    }
                }
                break;
        }
    }

    private void broadcast(String message) throws Exception {
        for (WebSocketSession ws : sessions) {
            if (ws.isOpen()) {
                ws.sendMessage(new TextMessage(message));
                logger.info("📤 Enviado para {}: {}", ws.getId(), message);
            }
        }
    }

    private void broadcastUserList() throws Exception {
        List<String> users = new ArrayList<>(userNames.values());
        Map<String, Object> msg = Map.of("type", "USER_LIST", "users", users);
        String payload = mapper.writeValueAsString(msg);

        for (WebSocketSession ws : sessions) {
            if (ws.isOpen()) {
                ws.sendMessage(new TextMessage(payload));
            }
        }
        logger.info("🔄 Lista de usuários atualizada: {}", users);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        sessions.remove(session);
        String name = userNames.remove(session);
        logger.info("➖ {} saiu (Session ID: {})", name, session.getId());
        broadcastUserList();
    }
}