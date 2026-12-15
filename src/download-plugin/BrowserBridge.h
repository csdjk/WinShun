#pragma once

#include <QHash>
#include <QTcpServer>
#include <functional>

namespace downloads {

// The browser can offer a URL but cannot name a local file, read the queue
// or invoke host commands. Only listen while the native session is active.
class BrowserBridge final : public QObject {
public:
    using Submit = std::function<QString(const QString&, qint64, bool)>;
    explicit BrowserBridge(Submit submit);
    QString configure(const QByteArray& sessionKey, bool zh);
    std::function<void()> onPing;
    bool active() const { return server.isListening(); }

private:
    void accept();
    void read(QTcpSocket* client);
    void handle(QTcpSocket* client, const QByteArray& body);
    Submit submit;
    QTcpServer server;
    QByteArray key;
    QHash<QByteArray, qint64> recent;
};

} // namespace downloads
