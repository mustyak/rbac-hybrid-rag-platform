# SCADA ve Endüstriyel Ağ Siber Güvenlik Politikası

## Sayfa 1
1. Erişim Kontrolü ve Şifreleme:
SCADA saha kontrolörlerine uzaktan erişim yalnızca IPsec IKEv2 (AES-256-GCM) VPN tüneli ve donanım tabanlı MFA doğrulaması üzerinden yapılacaktır.
OT/ICS ağı ile kurumsal IT ağı arasında DMZ katmanı ve çift yönlü firewall kuralı zorunludur.

## Sayfa 2
2. Olay Kaydı ve Denetim:
Tüm PLC program değişiklikleri ve operatör oturumları merkezi SIEM sunucusuna syslog (TLS 1.3) ile anlık aktarılacaktır.
Varsayılan üretici parolaları devreye alma öncesinde değiştirilecek ve parola uzunluğu en az 16 karakter olacaktır.
