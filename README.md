Folder	                Kegunaan
config	                Konfigurasi Telegram dan database
command            s	Perintah yang kamu ketik di Telegram
servic            es	Logika utama setiap fitur
handl            ers	Menangani pesan dan command masuk
utils            	    Fungsi bantuan, konversi harga dan nama pet
index.js	Menjalankan dan menghubungkan seluruh modul

git branch pertama yaitu refactor 
Apa saja yang sudah di perbaiki?
Bagian                                  Status
Import Express yang tidak digunakan	    Dihapus
Import input yang tidak digunakan	    Dihapus
Import client dan session Data	        Ditambahkan
Inisialisasi ulang bot State        	Dihapus
Pemanggilan sleep(res, ms)	            Dihapus
Urutan parameter /status            	Diperbaiki
await pada command asynchronous     	Ditambahkan
Validasi sender dan message kosong	    Ditambahkan
Kode login ulang yang dikomentari	    Dihapus