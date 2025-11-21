CREATE DATABASE IF NOT EXISTS school_db;

USE school_db;

CREATE TABLE IF NOT EXISTS students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    idno VARCHAR(15) UNIQUE,
    lastname VARCHAR(50),
    firstname VARCHAR(50),
    course VARCHAR(15),
    level VARCHAR(5),
    image VARCHAR(25)
);